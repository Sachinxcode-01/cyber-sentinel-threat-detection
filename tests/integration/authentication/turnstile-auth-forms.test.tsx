// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routerPushMock = vi.fn();
const routerRefreshMock = vi.fn();
const signInActionMock = vi.fn();
const signUpActionMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: routerPushMock,
    refresh: routerRefreshMock,
  }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/script', () => ({
  default: ({ onReady }: { onReady?: () => void }) => {
    onReady?.();
    return null;
  },
}));

vi.mock('@/features/auth/actions/sign-in.action', () => ({
  signInAction: (...args: unknown[]) => signInActionMock(...args),
}));

vi.mock('@/features/auth/actions/sign-up.action', () => ({
  signUpAction: (...args: unknown[]) => signUpActionMock(...args),
}));

import { LoginForm } from '@/features/auth/components/login-form';
import { RegisterForm } from '@/features/auth/components/register-form';

describe('Cloudflare Turnstile integration in LoginForm & RegisterForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete window.turnstile;
  });

  it('omits the Turnstile widget when no site key is configured', () => {
    render(<LoginForm supabaseConfigured oauthProviders={{ google: false, github: false }} />);
    expect(screen.queryByTestId('turnstile-widget-login')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign In' })).not.toBeDisabled();
  });

  it('renders Turnstile on LoginForm, gates submission until verified, forwards token, and resets on error', async () => {
    const callbacks: Array<(token: string) => void> = [];
    const resetMock = vi.fn();
    const removeMock = vi.fn();
    window.turnstile = {
      render: vi.fn((_el, opts) => {
        callbacks.push(opts.callback);
        return 'widget-login-1';
      }),
      reset: resetMock,
      remove: removeMock,
    };

    signInActionMock.mockResolvedValue({
      ok: false,
      code: 'invalid_credentials',
      message: 'Invalid credentials.',
    });

    render(
      <LoginForm
        supabaseConfigured
        oauthProviders={{ google: false, github: false }}
        turnstileSiteKey="1x00000000000000000000AA"
      />,
    );

    expect(screen.getByTestId('turnstile-widget-login')).toBeInTheDocument();
    const submitBtn = screen.getByRole('button', { name: 'Sign In' });
    expect(submitBtn).toBeDisabled();

    act(() => {
      callbacks[0]?.('cf-login-token');
    });
    await waitFor(() => expect(submitBtn).not.toBeDisabled());

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'analyst@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse battery staple' },
    });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(signInActionMock).toHaveBeenCalledWith({
        email: 'analyst@example.com',
        password: 'correct horse battery staple',
        next: '/dashboard',
        turnstileToken: 'cf-login-token',
      });
    });

    await waitFor(() => {
      expect(resetMock).toHaveBeenCalledWith('widget-login-1');
    });
    expect(submitBtn).toBeDisabled();
  });

  it('renders Turnstile on RegisterForm with signup action, forwards token, and resets on completion', async () => {
    const callbacks: Array<(token: string) => void> = [];
    const resetMock = vi.fn();
    window.turnstile = {
      render: vi.fn((_el, opts) => {
        expect(opts.action).toBe('signup');
        callbacks.push(opts.callback);
        return 'widget-signup-1';
      }),
      reset: resetMock,
    };

    signUpActionMock.mockResolvedValue({
      ok: true,
      data: {
        requiresEmailVerification: true,
        redirectTo: '/verify-email?email=meera%40example.com',
      },
    });

    render(
      <RegisterForm
        supabaseConfigured
        oauthProviders={{ google: false, github: false }}
        turnstileSiteKey="1x00000000000000000000AA"
      />,
    );

    expect(screen.getByTestId('turnstile-widget-signup')).toBeInTheDocument();
    const submitBtn = screen.getByRole('button', { name: 'Create Account' });
    expect(submitBtn).toBeDisabled();

    act(() => {
      callbacks[0]?.('cf-signup-token');
    });
    await waitFor(() => expect(submitBtn).not.toBeDisabled());

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Meera Nair' } });
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'meera@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse battery staple' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'correct horse battery staple' },
    });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(signUpActionMock).toHaveBeenCalledWith({
        fullName: 'Meera Nair',
        email: 'meera@example.com',
        password: 'correct horse battery staple',
        confirmPassword: 'correct horse battery staple',
        acceptedTerms: true,
        next: '/dashboard',
        turnstileToken: 'cf-signup-token',
      });
    });

    await waitFor(() => {
      expect(resetMock).toHaveBeenCalledWith('widget-signup-1');
    });
    expect(routerPushMock).toHaveBeenCalledWith('/verify-email?email=meera%40example.com');
  });
});
