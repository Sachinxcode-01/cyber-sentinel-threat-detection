import type { Metadata } from 'next';
import { PermissionExplorer } from '@/features/application-security/components/permission-explorer';

export const metadata: Metadata = {
  title: 'Android Permission Intelligence Explorer',
  description:
    'Explore official Android Manifest.permission capabilities, sensitivity tiers, legitimate uses, and security considerations.',
};

export default function ApplicationPermissionsPage() {
  return <PermissionExplorer />;
}
