'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ApiError, type ValidationErrors } from '@/types/auth';
import { FormError } from '@/components/ui/FormError';
import { Spinner } from '@/components/ui/Spinner';

const RATE_LIMIT_MESSAGE = 'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.';

function getSafeRedirectTarget(nextParam: string | null): string {
  if (!nextParam) {
    return '/admin';
  }

  const trimmed = nextParam.trim();
  const isInternalAdminPath =
    trimmed === '/admin' || trimmed.startsWith('/admin/') || trimmed.startsWith('/admin?');

  if (!isInternalAdminPath || trimmed.startsWith('//') || trimmed.startsWith('/admin/login')) {
    return '/admin';
  }

  return trimmed;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, status, login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});

  const isExpired = searchParams.get('expired') === '1';
  const redirectTarget = getSafeRedirectTarget(searchParams.get('next'));

  useEffect(() => {
    if (status === 'authenticated' && user?.role === 'admin') {
      router.replace(redirectTarget);
    }
  }, [redirectTarget, router, status, user]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setGeneralError(null);
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await login(email.trim(), password);
      router.replace(redirectTarget);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 422 && error.errors) {
          setFieldErrors(error.errors);
        } else if (error.status === 429) {
          setGeneralError(RATE_LIMIT_MESSAGE);
        } else {
          setGeneralError(error.message);
        }
      } else {
        setGeneralError('Terjadi kesalahan. Silakan coba lagi.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (status === 'loading' || (status === 'authenticated' && user?.role === 'admin')) {
    return (
      <div className="flex min-h-[280px] items-center justify-center rounded-[6px] border border-line bg-snow p-6">
        <Spinner className="h-5 w-5 text-spruce" label="Memeriksa sesi..." />
      </div>
    );
  }

  const emailError = fieldErrors.email?.[0];
  const passwordError = fieldErrors.password?.[0];

  return (
    <div className="rounded-[6px] border border-line bg-snow p-6 sm:p-8">
      <div className="mb-6">
        <div className="flex items-center gap-2.5">
          <span className="h-4 w-1 rounded-[2px] bg-blaze" aria-hidden="true" />
          <h1 className="font-display text-[28px] leading-[32px] font-bold text-spruce">
            Masuk admin
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-slate">
          Masuk menggunakan akun admin MiniShop untuk mengelola toko.
        </p>
      </div>

      {isExpired ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 flex items-start gap-2.5 rounded-[6px] border border-glacier/30 bg-glacier-soft px-3.5 py-3 text-sm text-glacier"
        >
          <svg
            className="mt-0.5 h-4 w-4 shrink-0"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
              clipRule="evenodd"
            />
          </svg>
          <span>Sesi Anda berakhir, silakan login kembali.</span>
        </div>
      ) : null}

      {generalError ? (
        <div className="mb-4">
          <FormError id="login-general-error" message={generalError} variant="banner" />
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-spruce">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? 'email-error' : undefined}
            placeholder="admin@minishop.com"
            className={`h-11 w-full rounded-[6px] bg-snow px-3.5 text-base text-spruce placeholder:text-stone transition-colors disabled:bg-mist disabled:text-slate ${
              emailError ? 'border-2 border-danger' : 'border border-stone'
            }`}
          />
          <FormError id="email-error" message={emailError} />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-spruce">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={isSubmitting}
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? 'password-error' : undefined}
              placeholder="Masukkan password"
              className={`h-11 w-full rounded-[6px] bg-snow pl-3.5 pr-12 text-base text-spruce placeholder:text-stone transition-colors disabled:bg-mist disabled:text-slate ${
                passwordError ? 'border-2 border-danger' : 'border border-stone'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={isSubmitting}
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex min-w-[44px] items-center justify-center rounded-r-[6px] text-slate hover:text-spruce disabled:cursor-not-allowed"
            >
              {showPassword ? (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.584 10.587a2 2 0 002.828 2.83M9.363 5.365A9.466 9.466 0 0112 5c4.478 0 8.268 2.943 9.543 7a9.97 9.97 0 01-1.563 3.029m-2.14 2.142A9.476 9.476 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.969 9.969 0 012.226-3.776" />
                </svg>
              ) : (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
          <FormError id="password-error" message={passwordError} />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[6px] bg-spruce px-5 text-base font-semibold text-snow transition-colors hover:bg-spruce-hover disabled:cursor-not-allowed disabled:bg-mist disabled:text-slate"
        >
          {isSubmitting ? (
            <>
              <Spinner className="h-4 w-4" />
              <span>Memproses...</span>
            </>
          ) : (
            <span>Masuk</span>
          )}
        </button>
      </form>
    </div>
  );
}
