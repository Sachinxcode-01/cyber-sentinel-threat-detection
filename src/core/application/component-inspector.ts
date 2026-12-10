import type { ParsedXmlElement } from '@/core/application/manifest-parser';
import type {
  ComponentInspectionSummary,
  ComponentType,
  DeclaredComponentInfo,
} from '@/core/application/types';

function getAttrString(el: ParsedXmlElement, name: string): string | null {
  return el.attributes.find((a) => a.name === name)?.resolvedString?.trim() || null;
}

function getAttrBool(el: ParsedXmlElement, name: string): boolean | null {
  return el.attributes.find((a) => a.name === name)?.booleanValue ?? null;
}

function extractIntentActions(el: ParsedXmlElement): string[] {
  const actions = new Set<string>();
  for (const child of el.children) {
    if (child.tagName === 'intent-filter') {
      for (const item of child.children) {
        if (item.tagName === 'action') {
          const actionName = getAttrString(item, 'name');
          if (actionName) actions.add(actionName);
        }
      }
    }
  }
  return Array.from(actions);
}

function buildExposureNote(info: {
  type: ComponentType;
  exported: boolean | null;
  permission: string | null;
  isAccessibilityService: boolean;
  isDeviceAdminReceiver: boolean;
}): string {
  if (info.isAccessibilityService) {
    return 'Declares an Android Accessibility Service (BIND_ACCESSIBILITY_SERVICE), which can observe or interact with screen content if explicitly enabled by the user.';
  }
  if (info.isDeviceAdminReceiver) {
    return 'Declares a Device Administrator receiver (BIND_DEVICE_ADMIN), which can request elevated device-management policies if activated.';
  }
  if (info.exported === true && !info.permission) {
    return `Exported ${info.type} without a declared android:permission guard; static inspection cannot establish whether it is safely handled or exploitable.`;
  }
  if (info.exported === true && info.permission) {
    return `Exported ${info.type} guarded by ${info.permission}.`;
  }
  if (info.exported === false) {
    return `Internal ${info.type} (android:exported="false").`;
  }
  return `Declared ${info.type} without an explicit android:exported attribute.`;
}

const TAG_TO_TYPE: Record<string, ComponentType> = {
  activity: 'activity',
  'activity-alias': 'activity',
  service: 'service',
  receiver: 'receiver',
  provider: 'provider',
};

/**
 * Inspects declared application components from a parsed AndroidManifest `<application>` tree.
 * Never classifies exported components as automatically vulnerable or generates exploit steps.
 */
export function inspectManifestComponents(root: ParsedXmlElement): ComponentInspectionSummary {
  const appEl = root.children.find((c) => c.tagName === 'application');
  const activities: DeclaredComponentInfo[] = [];
  const services: DeclaredComponentInfo[] = [];
  const receivers: DeclaredComponentInfo[] = [];
  const providers: DeclaredComponentInfo[] = [];

  if (appEl) {
    for (const child of appEl.children) {
      const compType = TAG_TO_TYPE[child.tagName];
      if (!compType) continue;

      const name = getAttrString(child, 'name') ?? '(unnamed)';
      const explicitExported = getAttrBool(child, 'exported');
      const permission = getAttrString(child, 'permission');
      const actions = extractIntentActions(child);

      // Before Android 12, an <intent-filter> without explicit android:exported defaulted to exported=true
      const inferredExported =
        explicitExported !== null ? explicitExported : actions.length > 0 ? true : null;

      const isAccessibilityService =
        compType === 'service' &&
        (permission === 'android.permission.BIND_ACCESSIBILITY_SERVICE' ||
          actions.includes('android.accessibilityservice.AccessibilityService'));

      const isDeviceAdminReceiver =
        compType === 'receiver' &&
        (permission === 'android.permission.BIND_DEVICE_ADMIN' ||
          actions.includes('android.app.action.DEVICE_ADMIN_ENABLED'));

      const entry: DeclaredComponentInfo = {
        type: compType,
        name,
        exported: inferredExported,
        permission,
        actions,
        isAccessibilityService,
        isDeviceAdminReceiver,
        exposureNote: buildExposureNote({
          type: compType,
          exported: inferredExported,
          permission,
          isAccessibilityService,
          isDeviceAdminReceiver,
        }),
      };

      if (compType === 'activity') activities.push(entry);
      else if (compType === 'service') services.push(entry);
      else if (compType === 'receiver') receivers.push(entry);
      else providers.push(entry);
    }
  }

  const all = [...activities, ...services, ...receivers, ...providers];
  const exportedCount = all.filter((c) => c.exported === true).length;
  const unprotectedExportedCount = all.filter(
    (c) => c.exported === true && !c.permission,
  ).length;

  return {
    totalComponents: all.length,
    activities,
    services,
    receivers,
    providers,
    exportedCount,
    unprotectedExportedCount,
    accessibilityServices: services.filter((s) => s.isAccessibilityService),
    deviceAdminReceivers: receivers.filter((r) => r.isDeviceAdminReceiver),
    limitations: [
      'Component declarations reflect static AndroidManifest.xml entries only; exported status alone does not establish runtime exploitability.',
    ],
  };
}
