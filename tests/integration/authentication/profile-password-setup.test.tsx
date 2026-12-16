// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routerPushMock = vi.fn();
const routerRefreshMock = vi.fn();
const refreshUserMock = vi.fn().mockResolvedValue(undefined);
const setAccountPasswordActionMock = vi.fn();
const verifyExistingAccountPasswordActionMock = vi.fn();
const updateProfileActionMock = vi.fn();
const usePathnameMock = vi.fn(() => '/dashboard');
const useSupabaseAuthMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: routerPushMock,
    refresh: routerRefreshMock,
  }),
  usePathname: () => usePathnameMock(),
}));

vi.mock('@/providers/SupabaseAuthProvider', () => ({
  useSupabaseAuth: () => useSupabaseAuthMock(),
}));

vi.mock('@/features/account-settings/actions/settings.actions', () => ({
  setAccountPasswordAction: (...args: unknown[]) => setAccountPasswordActionMock(...args),
  verifyExistingAccountPasswordAction: (...args: unknown[]) =>
    verifyExistingAccountPasswordActionMock(...args),
  changePasswordAction: vi.fn(),
  sendPasswordSetupForOAuthAction: vi.fn(),
  requestEmailChangeAction: vi.fn(),
  updateUserPreferencesAction: vi.fn(),
}));

vi.mock('@/features/profile/actions/update-profile.action', () => ({
  updateProfileAction: (...args: unknown[]) => updateProfileActionMock(...args),
}));

import { PasswordSetupBanner } from '@/components/navigation/password-setup-banner';
import { ProfileView } from '@/features/profile/components/profile-view';
import type { UserProfileViewData } from '@/features/profile/types/profile.types';

function makeProfile(overrides?: Partial<UserProfileViewData>): UserProfileViewData {
  return {
    id: 'user-oauth-1',
    email: 'oauth.user@example.com',
    emailVerified: true,
    fullName: 'OAuth Analyst',
    avatarUrl: null,
    avatarStyle: 'ink',
    avatarGender: 'auto',
    createdAt: '2026-12-01T10:00:00.000Z',
    providers: ['github'],
    hasPasswordIdentity: false,
    preferences: {
      preferredLanguage: 'en',
      reducedMotion: false,
      notificationsEnabled: true,
      externalReputationConsent: false,
    },
    schemaReady: true,
    ...overrides,
  };
}

describe('Profile OAuth password setup & prompt banner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    usePathnameMock.mockReturnValue('/dashboard');
    useSupabaseAuthMock.mockReturnValue({
      user: null,
      isLoading: false,
      isConfigured: true,
      refreshUser: refreshUserMock,
      signOut: vi.fn(),
    });
  });

  it('shows Set Account Password form in ProfileView for Google/GitHub users without a password and submits successfully', async () => {
    setAccountPasswordActionMock.mockResolvedValue({
      ok: true,
      data: {
        message:
          'Your account password has been set. You can now sign in with your email and password as well.',
      },
    });

    render(<ProfileView profile={makeProfile({ providers: ['google', 'github'] })} />);

    expect(screen.getByRole('heading', { name: 'Set Account Password' })).toBeInTheDocument();
    expect(screen.getByText('Google OAuth')).toBeInTheDocument();
    expect(screen.getByText('GitHub OAuth')).toBeInTheDocument();
    expect(screen.getByText('Not set')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'correct horse battery staple' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'correct horse battery staple' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Set Password' }));

    await waitFor(() => {
      expect(setAccountPasswordActionMock).toHaveBeenCalledWith({
        password: 'correct horse battery staple',
        confirmPassword: 'correct horse battery staple',
      });
    });

    expect(await screen.findByText(/your account password has been set/i)).toBeInTheDocument();
    expect(refreshUserMock).toHaveBeenCalled();
    expect(routerRefreshMock).toHaveBeenCalled();
  });

  it('hides the set-password form in ProfileView when user already has an email password identity', () => {
    render(
      <ProfileView
        profile={makeProfile({
          providers: ['google', 'email'],
          hasPasswordIdentity: true,
        })}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Account Password' })).toBeInTheDocument();
    expect(screen.getByText('Configured')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Set Password' })).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /update password in security settings/i }),
    ).toHaveAttribute('href', '/settings/security');
  });

  it('shows PasswordSetupBanner after OAuth sign-in without a password and hides when dismissed, on /profile, or when password exists', () => {
    useSupabaseAuthMock.mockReturnValue({
      user: {
        id: 'oauth-1',
        app_metadata: { provider: 'github', providers: ['github'] },
        identities: [{ provider: 'github' }],
      },
      isLoading: false,
      isConfigured: true,
      refreshUser: refreshUserMock,
      signOut: vi.fn(),
    });

    const { rerender } = render(<PasswordSetupBanner />);
    expect(screen.getByText(/github oauth/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Set Password in Profile' })).toHaveAttribute(
      'href',
      '/profile#set-password',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss password setup reminder' }));
    expect(screen.queryByRole('link', { name: 'Set Password in Profile' })).not.toBeInTheDocument();

    window.sessionStorage.clear();
    usePathnameMock.mockReturnValue('/profile');
    rerender(<PasswordSetupBanner />);
    expect(screen.queryByRole('link', { name: 'Set Password in Profile' })).not.toBeInTheDocument();

    usePathnameMock.mockReturnValue('/dashboard');
    useSupabaseAuthMock.mockReturnValue({
      user: {
        id: 'oauth-1',
        app_metadata: { provider: 'github', providers: ['github', 'email'] },
        identities: [{ provider: 'github' }, { provider: 'email' }],
      },
      isLoading: false,
      isConfigured: true,
      refreshUser: refreshUserMock,
      signOut: vi.fn(),
    });
    rerender(<PasswordSetupBanner />);
    expect(screen.queryByRole('link', { name: 'Set Password in Profile' })).not.toBeInTheDocument();

    useSupabaseAuthMock.mockReturnValue({
      user: {
        id: 'oauth-google-2',
        app_metadata: { provider: 'google', providers: ['google'], has_password: true },
        identities: [{ provider: 'google' }],
      },
      isLoading: false,
      isConfigured: true,
      refreshUser: refreshUserMock,
      signOut: vi.fn(),
    });
    rerender(<PasswordSetupBanner />);
    expect(screen.queryByRole('link', { name: 'Set Password in Profile' })).not.toBeInTheDocument();
  });

  it('allows OAuth users in ProfileView to verify an already-configured password and sync profile status', async () => {
    verifyExistingAccountPasswordActionMock.mockResolvedValue({
      ok: true,
      data: {
        message: 'Your existing password has been verified and synced with your profile.',
      },
    });

    render(<ProfileView profile={makeProfile({ providers: ['google'] })} />);

    fireEvent.click(screen.getByRole('button', { name: /already set a password\? verify it/i }));
    fireEvent.change(screen.getByLabelText('Current password'), {
      target: { value: 'existing passphrase 2027' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Verify Password' }));

    await waitFor(() => {
      expect(verifyExistingAccountPasswordActionMock).toHaveBeenCalledWith({
        currentPassword: 'existing passphrase 2027',
      });
    });

    expect(
      await screen.findByText(/your existing password has been verified and synced/i),
    ).toBeInTheDocument();
    expect(refreshUserMock).toHaveBeenCalled();
    expect(routerRefreshMock).toHaveBeenCalled();
  });
});
