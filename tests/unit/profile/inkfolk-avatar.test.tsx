// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserAvatar } from '@/components/navigation/user-avatar';
import {
  INKFOLK_CATEGORY_OPTIONS,
  parseAvatarPreferencesFromMetadata,
  resolveDefaultAvatarStyle,
  resolveUserAvatarSeed,
} from '@/features/profile/lib/avatar';
import { updateProfileSchema } from '@/features/profile/schemas/profile.schema';
import { ProfileView } from '@/features/profile/components/profile-view';
import type { UserProfileViewData } from '@/features/profile/types/profile.types';

const refreshMock = vi.fn();
const refreshUserMock = vi.fn().mockResolvedValue(undefined);
const updateProfileActionMock = vi.fn().mockResolvedValue({
  ok: true,
  data: { fullName: 'Aarav Mehta', avatarStyle: 'clay', avatarGender: 'masculine' },
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: refreshMock,
  }),
}));

vi.mock('@/providers/SupabaseAuthProvider', () => ({
  useSupabaseAuth: () => ({
    refreshUser: refreshUserMock,
  }),
}));

vi.mock('@/features/profile/actions/update-profile.action', () => ({
  updateProfileAction: (input: unknown) => updateProfileActionMock(input),
}));

const baseProfile: UserProfileViewData = {
  id: 'user-412',
  email: 'aarav@example.com',
  emailVerified: true,
  fullName: 'Aarav Mehta',
  avatarUrl: null,
  avatarStyle: 'studio',
  avatarGender: 'auto',
  createdAt: '2026-12-01T00:00:00.000Z',
  providers: ['email'],
  hasPasswordIdentity: true,
  preferences: {
    preferredLanguage: 'en',
    reducedMotion: false,
    notificationsEnabled: true,
    externalReputationConsent: false,
  },
  schemaReady: true,
};

describe('Inkfolk avatar helpers and UI integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('selects deterministic default styles by provider category and validates metadata', () => {
    expect(resolveDefaultAvatarStyle(['github'])).toBe('ink');
    expect(resolveDefaultAvatarStyle(['google'])).toBe('folk');
    expect(resolveDefaultAvatarStyle(['email'])).toBe('studio');

    expect(
      parseAvatarPreferencesFromMetadata(
        { avatar_style: 'doodle', avatar_gender: 'feminine' },
        ['google'],
      ),
    ).toEqual({
      avatarStyle: 'doodle',
      avatarGender: 'feminine',
    });

    expect(
      parseAvatarPreferencesFromMetadata(
        { avatar_style: 'unknown-style', avatar_gender: 'invalid' },
        ['github'],
      ),
    ).toEqual({
      avatarStyle: 'ink',
      avatarGender: 'auto',
    });
  });

  it('clamps and normalizes avatar seeds to Inkfolk constraints', () => {
    expect(resolveUserAvatarSeed('', '  ')).toBe('cybersentinel-member');
    expect(resolveUserAvatarSeed('a'.repeat(200))).toHaveLength(128);
  });

  it('validates profile schema with optional Inkfolk style and gender', () => {
    expect(
      updateProfileSchema.safeParse({
        fullName: 'Aarav Mehta',
        avatarStyle: 'pop',
        avatarGender: 'feminine',
      }).success,
    ).toBe(true);

    expect(
      updateProfileSchema.safeParse({
        fullName: 'Aarav Mehta',
        avatarStyle: 'not-a-style',
      }).success,
    ).toBe(false);
  });

  it('uses Inkfolk SVG avatar when Google/GitHub photo is absent or fails to load', () => {
    const { rerender } = render(
      <UserAvatar
        avatarUrl={null}
        seed="user-412"
        alt="Aarav Mehta"
        size={48}
        avatarStyle="studio"
      />,
    );

    const inkfolkImg = screen.getByAltText('Aarav Mehta') as HTMLImageElement;
    expect(inkfolkImg.src.startsWith('data:image/svg+xml')).toBe(true);

    rerender(
      <UserAvatar
        avatarUrl="https://avatars.githubusercontent.com/u/12345"
        seed="user-412"
        alt="Aarav Mehta"
        size={48}
        avatarStyle="ink"
      />,
    );

    const githubImg = screen.getByAltText('Aarav Mehta') as HTMLImageElement;
    expect(githubImg.getAttribute('src')).toBe('https://avatars.githubusercontent.com/u/12345');

    fireEvent.error(githubImg);
    const fallbackImg = screen.getByAltText('Aarav Mehta') as HTMLImageElement;
    expect(fallbackImg.src.startsWith('data:image/svg+xml')).toBe(true);
  });

  it('renders all 6 Inkfolk style categories in ProfileView and saves selected category', async () => {
    render(<ProfileView profile={baseProfile} />);

    for (const option of INKFOLK_CATEGORY_OPTIONS) {
      expect(
        screen.getByRole('button', { name: new RegExp(`^${option.name}\\b`, 'i') }),
      ).toBeInTheDocument();
    }

    fireEvent.click(screen.getByRole('button', { name: /Clay/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Masculine' }));
    fireEvent.click(screen.getByRole('button', { name: /Save Profile Image/i }));

    await waitFor(() => {
      expect(updateProfileActionMock).toHaveBeenCalledWith({
        fullName: 'Aarav Mehta',
        avatarStyle: 'clay',
        avatarGender: 'masculine',
      });
    });

    expect(refreshUserMock).toHaveBeenCalled();
    expect(refreshMock).toHaveBeenCalled();
  });
});
