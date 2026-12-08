import type { ReactNode } from 'react';
import { SettingsShell } from '@/features/account-settings/components/settings-shell';

export default function SettingsSectionLayout({ children }: { children: ReactNode }) {
  return <SettingsShell>{children}</SettingsShell>;
}
