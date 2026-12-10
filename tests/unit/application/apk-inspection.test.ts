import { describe, expect, it } from 'vitest';
import { parseApkBuffer } from '@/core/application/apk-parser';
import { compareApkMetadata } from '@/core/application/application-comparator';
import { evaluateApplicationSecurity } from '@/core/application/assessment-engine';
import { assessPackageIdentity } from '@/core/application/package-analyzer';
import { analyzeAndroidPermissions } from '@/core/application/permission-analyzer';
import { classifyPermission } from '@/core/application/permission-classifier';
import { computeSha256Hex, isValidSha256 } from '@/core/crypto/file-hash';
import { buildSyntheticApkBytes } from '../../fixtures/application-security/apk-fixture-builder';

describe('Phase 07 APK Static Inspection & Application Security Engine', () => {
  it('parses a valid synthetic APK with binary AXML manifest, components, permissions, v2 certificate, and SHA-256', async () => {
    const apkBytes = buildSyntheticApkBytes({
      packageName: 'com.example.benignnotes',
      appLabel: 'Offline Notes',
      versionName: '2.4.1',
      versionCode: 241,
      minSdkVersion: 24,
      targetSdkVersion: 34,
      permissions: ['android.permission.POST_NOTIFICATIONS'],
      debuggable: false,
      usesCleartextTraffic: false,
      components: [
        {
          type: 'activity',
          name: 'com.example.benignnotes.MainActivity',
          exported: true,
          actions: ['android.intent.action.MAIN'],
        },
        {
          type: 'service',
          name: 'com.example.benignnotes.SyncService',
          exported: false,
        },
      ],
      includeV2Cert: true,
      certSubjectCn: 'Example Notes Studio',
    });

    const outcome = await parseApkBuffer(apkBytes, {
      fileName: 'offline-notes.apk',
      fileSizeBytes: apkBytes.byteLength,
    });

    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    const meta = outcome.metadata;
    expect(meta.packageName).toBe('com.example.benignnotes');
    expect(meta.appLabel).toBe('Offline Notes');
    expect(meta.appLabelStatus).toBe('resolved');
    expect(meta.versionName).toBe('2.4.1');
    expect(meta.versionCode).toBe(241);
    expect(meta.minSdkVersion).toBe(24);
    expect(meta.targetSdkVersion).toBe(34);
    expect(meta.requestedPermissions).toEqual(['android.permission.POST_NOTIFICATIONS']);
    expect(meta.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(meta.certificates.status).toBe('metadata-inspected-only');
    expect(meta.certificates.certificateCount).toBe(1);
    expect(meta.certificates.certificates[0]?.subject).toContain('CN=Example Notes Studio');
    expect(meta.components?.totalComponents).toBe(2);
    expect(meta.components?.exportedCount).toBe(1);

    // Benign app from official marketplace stays low risk
    const report = evaluateApplicationSecurity({
      mode: 'apk-file',
      installationSource: 'official-marketplace',
      apkMetadata: meta,
    });
    expect(report.riskScore).toBeLessThan(20);
    expect(report.riskLevel).toBe('low');
  });

  it('computes deterministic 64-char SHA-256 hashes via Web Crypto', async () => {
    const emptyHash = await computeSha256Hex(new Uint8Array(0));
    expect(emptyHash).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(isValidSha256(emptyHash)).toBe(true);
    expect(isValidSha256('not-a-hash')).toBe(false);
  });

  it('classifies permissions accurately and avoids treating normal permissions as malicious', () => {
    const net = classifyPermission('android.permission.INTERNET');
    expect(net.category).toBe('network');
    expect(net.approvalType).toBe('normal');
    expect(net.sensitivity).toBe('low');

    const benignPermAnalysis = analyzeAndroidPermissions([
      'android.permission.INTERNET',
      'android.permission.ACCESS_NETWORK_STATE',
      'android.permission.POST_NOTIFICATIONS',
    ]);
    expect(benignPermAnalysis.combinations).toHaveLength(0);
    expect(benignPermAnalysis.specialCapabilityCount).toBe(0);

    const benignReport = evaluateApplicationSecurity({
      mode: 'permissions',
      installationSource: 'official-marketplace',
      selectedPermissions: ['android.permission.INTERNET', 'android.permission.CAMERA'],
    });
    expect(benignReport.riskScore).toBeLessThan(20);
  });

  it('detects correlated spyware/trojan permission combinations and impersonation signals', async () => {
    const trojanApk = buildSyntheticApkBytes({
      packageName: 'com.fake.sbi.kyc.update',
      appLabel: 'YONO SBI KYC',
      versionName: '1.0',
      versionCode: 1,
      minSdkVersion: 21,
      targetSdkVersion: 28,
      permissions: [
        'android.permission.INTERNET',
        'android.permission.READ_SMS',
        'android.permission.RECEIVE_SMS',
        'android.permission.BIND_ACCESSIBILITY_SERVICE',
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.REQUEST_INSTALL_PACKAGES',
      ],
      debuggable: true,
      usesCleartextTraffic: true,
      components: [
        {
          type: 'service',
          name: 'com.fake.AccessibilityWatcher',
          exported: true,
          permission: 'android.permission.BIND_ACCESSIBILITY_SERVICE',
        },
      ],
    });

    const parsed = await parseApkBuffer(trojanApk, {
      fileName: 'yono-kyc.apk',
      fileSizeBytes: trojanApk.byteLength,
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const report = evaluateApplicationSecurity({
      mode: 'apk-file',
      installationSource: 'messaging-app',
      claimedOrganization: 'State Bank of India',
      apkMetadata: parsed.metadata,
    });

    expect(report.riskScore).toBeGreaterThanOrEqual(60);
    expect(['high', 'critical']).toContain(report.riskLevel);
    expect(report.identityAssessment?.status).toBe('potential-impersonation');
    expect(report.permissionAnalysis?.combinations.length).toBeGreaterThanOrEqual(2);
    expect(report.apkMetadata?.components?.accessibilityServices).toHaveLength(1);
  });

  it('never treats exact package-name match alone as proof of authenticity when sideloaded', () => {
    const idCheck = assessPackageIdentity({
      packageName: 'com.sbi.lotusintouch',
      appLabel: 'YONO SBI',
      installationSource: 'messaging-app',
    });

    expect(idCheck.impersonationSignals.length).toBeGreaterThan(0);
    expect(idCheck.limitations.some((l) => l.includes('never proves publisher authenticity'))).toBe(true);
  });

  it('compares two APK metadata reports cleanly without false tampering claims', async () => {
    const apkA = buildSyntheticApkBytes({
      packageName: 'com.example.wallet',
      appLabel: 'Example Wallet',
      versionName: '1.0.0',
      versionCode: 1,
      minSdkVersion: 24,
      targetSdkVersion: 33,
      permissions: ['android.permission.INTERNET', 'android.permission.CAMERA'],
      includeV2Cert: true,
      certSubjectCn: 'Example Dev A',
    });
    const apkB = buildSyntheticApkBytes({
      packageName: 'com.example.wallet',
      appLabel: 'Example Wallet',
      versionName: '1.1.0',
      versionCode: 2,
      minSdkVersion: 24,
      targetSdkVersion: 34,
      permissions: [
        'android.permission.INTERNET',
        'android.permission.CAMERA',
        'android.permission.READ_SMS',
      ],
      includeV2Cert: true,
      certSubjectCn: 'Example Dev B',
    });

    const resA = await parseApkBuffer(apkA, { fileName: 'a.apk', fileSizeBytes: apkA.byteLength });
    const resB = await parseApkBuffer(apkB, { fileName: 'b.apk', fileSizeBytes: apkB.byteLength });
    expect(resA.ok && resB.ok).toBe(true);
    if (!resA.ok || !resB.ok) return;

    const diff = compareApkMetadata(resA.metadata, resB.metadata);
    expect(diff.packageNameChanged).toBe(false);
    expect(diff.versionChanged).toBe(true);
    expect(diff.sha256Changed).toBe(true);
    expect(diff.targetSdkDelta).toBe(1);
    expect(diff.addedPermissions).toEqual(['android.permission.READ_SMS']);
    expect(diff.removedPermissions).toEqual([]);
    expect(diff.certificateFingerprintsChanged).toBe(true);
    expect(diff.limitations.some((l) => l.includes('Different SHA-256 hashes alone do not indicate'))).toBe(
      true,
    );
  });

  it('marks unassessed radar dimensions explicitly instead of fabricating zero-risk values', () => {
    const report = evaluateApplicationSecurity({
      mode: 'file-hash',
      sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    });

    const permAxis = report.radarDimensions.find((d) => d.key === 'permission-sensitivity');
    const repAxis = report.radarDimensions.find((d) => d.key === 'reputation-evidence');
    expect(permAxis?.assessed).toBe(false);
    expect(permAxis?.score).toBeNull();
    expect(repAxis?.assessed).toBe(false);
    expect(repAxis?.score).toBeNull();
    expect(report.riskScore).toBe(0);
  });

  it('evaluates reproducible detection performance across benign and suspicious fixtures', async () => {
    const benign1 = await parseApkBuffer(
      buildSyntheticApkBytes({
        packageName: 'org.example.calculator',
        appLabel: 'Simple Calculator',
        versionName: '1.0',
        versionCode: 1,
        targetSdkVersion: 34,
        permissions: [],
      }),
      { fileName: 'calc.apk', fileSizeBytes: 1024 },
    );
    const benign2 = await parseApkBuffer(
      buildSyntheticApkBytes({
        packageName: 'org.example.camera',
        appLabel: 'Photo Scanner',
        versionName: '2.0',
        versionCode: 2,
        targetSdkVersion: 34,
        permissions: [
          'android.permission.CAMERA',
          'android.permission.READ_MEDIA_IMAGES',
          'android.permission.INTERNET',
        ],
      }),
      { fileName: 'cam.apk', fileSizeBytes: 1024 },
    );
    const suspicious1 = await parseApkBuffer(
      buildSyntheticApkBytes({
        packageName: 'com.kyc.update.tool',
        appLabel: 'BHIM KYC Support',
        versionName: '1.0',
        versionCode: 1,
        targetSdkVersion: 28,
        permissions: [
          'android.permission.INTERNET',
          'android.permission.READ_SMS',
          'android.permission.BIND_ACCESSIBILITY_SERVICE',
          'android.permission.SYSTEM_ALERT_WINDOW',
        ],
      }),
      { fileName: 'kyc.apk', fileSizeBytes: 1024 },
    );

    expect(benign1.ok && benign2.ok && suspicious1.ok).toBe(true);
    if (!benign1.ok || !benign2.ok || !suspicious1.ok) return;

    const rB1 = evaluateApplicationSecurity({
      mode: 'apk-file',
      installationSource: 'official-marketplace',
      apkMetadata: benign1.metadata,
    });
    const rB2 = evaluateApplicationSecurity({
      mode: 'apk-file',
      installationSource: 'official-marketplace',
      apkMetadata: benign2.metadata,
    });
    const rS1 = evaluateApplicationSecurity({
      mode: 'apk-file',
      installationSource: 'messaging-app',
      apkMetadata: suspicious1.metadata,
    });

    expect(rB1.riskScore).toBeLessThan(20);
    expect(rB2.riskScore).toBeLessThan(25);
    expect(rS1.riskScore).toBeGreaterThanOrEqual(60);
  });
});
