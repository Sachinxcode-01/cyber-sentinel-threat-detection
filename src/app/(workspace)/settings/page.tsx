import type { Metadata } from 'next';
import { SettingsView } from '@/components/settings/SettingsView';

export const metadata: Metadata = {
  title: 'Workspace Settings',
  description:
    'Configure CyberSentinel live vs. sample data modes, cookie and analytics consent preferences, and transient session reset.',
};

export default function SettingsPage() {
  return <SettingsView />;
}
