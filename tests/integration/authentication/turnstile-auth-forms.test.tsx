// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routerPushMock = vi.fn();
const routerRefreshMock = vi.fn();
const searchParamsMock = vi.fn(() => new URLSearchParams());
const signInActionMock = vi.fn();
const signUpActionMock = vi.fn();
const requestPasswordResetActionMock = vi.fn();
const resendVerificationActionMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: routerPushMock,
    refresh: routerRefreshMock,
  }),
  useSearchParams: () => searchParamsMock(),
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

vi.mock('@/features/auth/actions/password-recovery.action', () => ({
  requestPasswordResetAction: (...args: unknown[]) => requestPasswordResetActionMock(...args),
  resendVerificationAction: (...args: unknown[]) => resendVerificationActionMock(...args),
}));

import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form';
import { LoginForm } from '@/features/auth/components/login-form';
import { RegisterForm } from '@/features/auth/components/register-form';
import { VerificationPanel } from '@/features/auth/components/verification-panel';

describe('Cloudflare Turnstile integration in LoginForm & RegisterForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    searchParamsMock.mockReturnValue(new URLSearchParams());
    delete window.turnstile;
  });

  it('omits the Turnstile widget when no site key is configured or when null is explicitly passed', () => {
    render(<LoginForm supabaseConfigured oauthProviders={{ google: false, github: false }} />);
    expect(screen.queryByTestId('turnstile-widget-login')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign In' })).not.toBeDisabled();

    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    render(
      <LoginForm
        supabaseConfigured
        oauthProviders={{ google: false, github: false }}
        turnstileSiteKey={null}
      />,
    );
    render(
      <RegisterForm
        supabaseConfigured
        oauthProviders={{ google: false, github: false }}
        turnstileSiteKey={null}
      />,
    );
    expect(screen.queryByTestId('turnstile-widget-login')).not.toBeInTheDocument();
    expect(screen.queryByTestId('turnstile-widget-signup')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Sign In' })[1]).not.toBeDisabled();
    expect(screen.getByRole('button', { name: 'Create Account' })).not.toBeDisabled();
  });

  it('preserves a fresh token supplied by window.turnstile.reset after a rejected authentication attempt', async () => {
    let renderCallback: ((token: string) => void) | undefined;
    const resetMock = vi.fn(() => {
      renderCallback?.('cf-fresh-login-token');
    });
    window.turnstile = {
      render: vi.fn((_el, opts) => {
        renderCallback = opts.callback;
        return 'widget-login-reset';
      }),
      reset: resetMock,
    };

    signInActionMock
      .mockResolvedValueOnce({
        ok: false,
        code: 'invalid_credentials',
        message: 'Invalid credentials.',
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { redirectTo: '/dashboard' },
      });

    render(
      <LoginForm
        supabaseConfigured
        oauthProviders={{ google: false, github: false }}
        turnstileSiteKey="1x00000000000000000000AA"
      />,
    );

    act(() => {
      renderCallback?.('cf-initial-login-token');
    });
    const submitBtn = screen.getByRole('button', { name: 'Sign In' });
    await waitFor(() => expect(submitBtn).not.toBeDisabled());

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'analyst@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'wrong-password-123' },
    });
    fireEvent.click(submitBtn);

    await waitFor(() => expect(resetMock).toHaveBeenCalledWith('widget-login-reset'));
    await waitFor(() => expect(submitBtn).not.toBeDisabled());

    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct horse battery staple' },
    });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(signInActionMock).toHaveBeenLastCalledWith({
        email: 'analyst@example.com',
        password: 'correct horse battery staple',
        next: '/dashboard',
        turnstileToken: 'cf-fresh-login-token',
      });
    });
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

  it('renders Turnstile on ForgotPasswordForm, forwards token, and resets after submit', async () => {
    const callbacks: Array<(token: string) => void> = [];
    const resetMock = vi.fn();
    window.turnstile = {
      render: vi.fn((_el, opts) => {
        expect(opts.action).toBe('forgot-password');
        callbacks.push(opts.callback);
        return 'widget-forgot-1';
      }),
      reset: resetMock,
    };

    requestPasswordResetActionMock.mockResolvedValue({
      ok: true,
      data: { message: 'Reset instructions sent.' },
    });

    render(
      <ForgotPasswordForm supabaseConfigured turnstileSiteKey="1x00000000000000000000AA" />,
    );

    expect(screen.getByTestId('turnstile-widget-forgot-password')).toBeInTheDocument();
    const submitBtn = screen.getByRole('button', { name: 'Send Reset Link' });
    expect(submitBtn).toBeDisabled();

    act(() => {
      callbacks[0]?.('cf-forgot-token');
    });
    await waitFor(() => expect(submitBtn).not.toBeDisabled());

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'analyst@example.com' },
    });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(requestPasswordResetActionMock).toHaveBeenCalledWith({
        email: 'analyst@example.com',
        turnstileToken: 'cf-forgot-token',
      });
    });

    await waitFor(() => {
      expect(resetMock).toHaveBeenCalledWith('widget-forgot-1');
    });
  });

  it('renders Turnstile on VerificationPanel resend, forwards token, and resets after submit', async () => {
    searchParamsMock.mockReturnValue(new URLSearchParams('email=analyst@example.com'));
    const callbacks: Array<(token: string) => void> = [];
    const resetMock = vi.fn();
    window.turnstile = {
      render: vi.fn((_el, opts) => {
        expect(opts.action).toBe('resend-verification');
        callbacks.push(opts.callback);
        return 'widget-resend-1';
      }),
      reset: resetMock,
    };

    resendVerificationActionMock.mockResolvedValue({
      ok: true,
      data: { message: 'Confirmation sent.' },
    });

    render(<VerificationPanel turnstileSiteKey="1x00000000000000000000AA" />);

    expect(screen.getByTestId('turnstile-widget-resend-verification')).toBeInTheDocument();
    const resendBtn = screen.getByRole('button', { name: 'Resend Confirmation Email' });
    expect(resendBtn).toBeDisabled();

    act(() => {
      callbacks[0]?.('cf-resend-token');
    });
    await waitFor(() => expect(resendBtn).not.toBeDisabled());

    fireEvent.click(resendBtn);

    await waitFor(() => {
      expect(resendVerificationActionMock).toHaveBeenCalledWith({
        email: 'analyst@example.com',
        turnstileToken: 'cf-resend-token',
      });
    });

    await waitFor(() => {
      expect(resetMock).toHaveBeenCalledWith('widget-resend-1');
    });
  });
});
