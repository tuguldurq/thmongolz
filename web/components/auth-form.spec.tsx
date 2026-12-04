import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthForm } from './auth-form';

const push = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}));

describe('AuthForm', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    push.mockReset();
    refresh.mockReset();
  });

  it('presents the required registration fields and a password policy', () => {
    render(<AuthForm mode="register" />);

    expect(screen.getByLabelText('Username')).toBeRequired();
    expect(screen.getByLabelText('Display name')).toBeRequired();
    expect(screen.getByLabelText('Email address')).toBeRequired();
    expect(screen.getByLabelText('Password')).toHaveAttribute('minlength', '12');
  });

  it('surfaces authentication failures without exposing internals', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Invalid credentials' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      }),
    );
    render(<AuthForm mode="login" />);
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'developer@example.test' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'not-the-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
    expect(push).not.toHaveBeenCalled();
  });
});
