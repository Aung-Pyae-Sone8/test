import { useState } from 'react';
import type { FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { csrfToken } from '@/const/data';
import { cn } from '@/lib/utils';
import { send, reset } from '@/routes/password/otp';
import type { LaravelErrorResponse } from '@/types/types';

type Props = {
    onLoginClick: () => void;
};

type ResetStep = 'request' | 'reset' | 'done';
type ForgotPasswordField =
    | 'email'
    | 'otp'
    | 'password'
    | 'passwordConfirmation';
type ForgotPasswordErrors = Partial<Record<ForgotPasswordField, string>>;

export default function ForgotPassword({ onLoginClick }: Props) {
    const [step, setStep] = useState<ResetStep>('request');
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordConfirmation, setShowPasswordConfirmation] =
        useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState<ForgotPasswordErrors>({});
    const [submitting, setSubmitting] = useState(false);

    function clearFieldError(field: ForgotPasswordField) {
        setFieldErrors((current) => {
            if (!current[field]) {
                return current;
            }

            const next = { ...current };
            delete next[field];

            return next;
        });
    }

    async function requestOtp(event: FormEvent) {
        event.preventDefault();
        setError('');
        setMessage('');

        const validationErrors = validateRequest(email);
        setFieldErrors(validationErrors);

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch(send.url(), {
                method: send().method,
                credentials: 'same-origin',
                headers: jsonHeaders(),
                body: JSON.stringify({ email }),
            });

            if (!response.ok) {
                const responseErrors =
                    await forgotPasswordErrorsFromResponse(response);
                setFieldErrors(responseErrors.fields);
                setError(responseErrors.message);
                return;
            }

            setMessage(
                'We sent a 6-digit reset code to your email. It expires in 10 minutes.',
            );
            setStep('reset');
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : 'Could not send the reset code. Please try again.',
            );
        } finally {
            setSubmitting(false);
        }
    }

    async function resetPassword(event: FormEvent) {
        event.preventDefault();
        setError('');
        setMessage('');

        const validationErrors = validateReset({
            email,
            otp,
            password,
            passwordConfirmation,
        });
        setFieldErrors(validationErrors);

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch(reset.url(), {
                method: reset().method,
                credentials: 'same-origin',
                headers: jsonHeaders(),
                body: JSON.stringify({
                    email,
                    otp,
                    password,
                    password_confirmation: passwordConfirmation,
                }),
            });

            if (!response.ok) {
                const responseErrors =
                    await forgotPasswordErrorsFromResponse(response);
                setFieldErrors(responseErrors.fields);
                setError(responseErrors.message);
                return;
            }

            setOtp('');
            setPassword('');
            setPasswordConfirmation('');
            setMessage('Your password has been reset. You can now sign in.');
            setStep('done');
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : 'Could not reset your password. Please try again.',
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="grid min-h-screen place-items-center bg-muted/40 p-4">
            <Card className="w-full max-w-md rounded-lg">
                <CardHeader>
                    <CardTitle>Forgot password</CardTitle>
                    <CardDescription>
                        Reset your password with a one-time email code.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {step === 'request' && (
                        <form
                            className="space-y-4"
                            noValidate
                            onSubmit={requestOtp}
                        >
                            <EmailField
                                email={email}
                                error={fieldErrors.email}
                                onChange={(value) => {
                                    setEmail(value);
                                    clearFieldError('email');
                                }}
                            />

                            {error && (
                                <p className="text-sm text-destructive">
                                    {error}
                                </p>
                            )}

                            <Button className="w-full" disabled={submitting}>
                                {submitting ? 'Sending...' : 'Send OTP'}
                            </Button>
                        </form>
                    )}

                    {step === 'reset' && (
                        <form
                            className="space-y-4"
                            noValidate
                            onSubmit={resetPassword}
                        >
                            {message && (
                                <p className="text-sm text-emerald-600">
                                    {message}
                                </p>
                            )}

                            <EmailField
                                email={email}
                                error={fieldErrors.email}
                                onChange={(value) => {
                                    setEmail(value);
                                    clearFieldError('email');
                                }}
                            />

                            <div className="space-y-2">
                                <label
                                    className="text-sm font-medium"
                                    htmlFor="reset-otp"
                                >
                                    OTP code
                                </label>
                                <Input
                                    id="reset-otp"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    aria-invalid={Boolean(fieldErrors.otp)}
                                    aria-describedby="reset-otp-error"
                                    className={errorBorder(fieldErrors.otp)}
                                    value={otp}
                                    onChange={(event) => {
                                        setOtp(
                                            event.target.value.replace(
                                                /\D/g,
                                                '',
                                            ),
                                        );
                                        clearFieldError('otp');
                                    }}
                                />
                                <FieldError
                                    id="reset-otp-error"
                                    message={fieldErrors.otp}
                                />
                            </div>

                            <PasswordField
                                id="reset-password"
                                label="New password"
                                autoComplete="new-password"
                                value={password}
                                error={fieldErrors.password}
                                showPassword={showPassword}
                                onShowPasswordChange={setShowPassword}
                                onChange={(value) => {
                                    setPassword(value);
                                    clearFieldError('password');
                                }}
                            />

                            <PasswordField
                                id="reset-password-confirmation"
                                label="Confirm password"
                                autoComplete="new-password"
                                value={passwordConfirmation}
                                error={fieldErrors.passwordConfirmation}
                                showPassword={showPasswordConfirmation}
                                onShowPasswordChange={
                                    setShowPasswordConfirmation
                                }
                                onChange={(value) => {
                                    setPasswordConfirmation(value);
                                    clearFieldError('passwordConfirmation');
                                }}
                            />

                            {error && (
                                <p className="text-sm text-destructive">
                                    {error}
                                </p>
                            )}

                            <div className="flex flex-col gap-2 sm:flex-row">
                                <Button
                                    className="sm:flex-1"
                                    disabled={submitting}
                                >
                                    {submitting
                                        ? 'Resetting...'
                                        : 'Reset password'}
                                </Button>
                                <Button
                                    className="sm:flex-1"
                                    type="button"
                                    variant="outline"
                                    onClick={() => setStep('request')}
                                >
                                    Back
                                </Button>
                            </div>
                        </form>
                    )}

                    {step === 'done' && (
                        <div className="space-y-4">
                            {message && (
                                <p className="text-sm text-emerald-600">
                                    {message}
                                </p>
                            )}
                            <Button className="w-full" onClick={onLoginClick}>
                                Sign in
                            </Button>
                        </div>
                    )}

                    <div className="mt-4 text-center text-sm text-muted-foreground">
                        Remember your password?{' '}
                        <Button
                            className="h-auto p-0"
                            type="button"
                            variant="link"
                            onClick={onLoginClick}
                        >
                            Sign in
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

function EmailField({
    email,
    error,
    onChange,
}: {
    email: string;
    error?: string;
    onChange: (value: string) => void;
}) {
    return (
        <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="forgot-email">
                Email
            </label>
            <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(error)}
                aria-describedby="forgot-email-error"
                className={errorBorder(error)}
                value={email}
                onChange={(event) => onChange(event.target.value)}
            />
            <FieldError id="forgot-email-error" message={error} />
        </div>
    );
}

function PasswordField({
    id,
    label,
    autoComplete,
    value,
    error,
    showPassword,
    onShowPasswordChange,
    onChange,
}: {
    id: string;
    label: string;
    autoComplete: string;
    value: string;
    error?: string;
    showPassword: boolean;
    onShowPasswordChange: (value: boolean) => void;
    onChange: (value: string) => void;
}) {
    return (
        <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor={id}>
                {label}
            </label>
            <div className="relative">
                <Input
                    id={id}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={autoComplete}
                    aria-invalid={Boolean(error)}
                    aria-describedby={`${id}-error`}
                    className={cn('pr-10', errorBorder(error))}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                />
                <button
                    type="button"
                    onClick={() => onShowPasswordChange(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                    aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                    }
                    aria-pressed={showPassword}
                    tabIndex={-1}
                >
                    {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                    ) : (
                        <Eye className="h-4 w-4" />
                    )}
                </button>
            </div>
            <FieldError id={`${id}-error`} message={error} />
        </div>
    );
}

function validateRequest(email: string): ForgotPasswordErrors {
    const errors: ForgotPasswordErrors = {};

    if (!email.trim()) {
        errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        errors.email = 'Enter a valid email address.';
    }

    return errors;
}

function validateReset(values: {
    email: string;
    otp: string;
    password: string;
    passwordConfirmation: string;
}): ForgotPasswordErrors {
    const errors = validateRequest(values.email);

    if (!values.otp.trim()) {
        errors.otp = 'OTP code is required.';
    } else if (!/^\d{6}$/.test(values.otp.trim())) {
        errors.otp = 'OTP code must be 6 digits.';
    }

    if (!values.password) {
        errors.password = 'Password is required.';
    } else if (values.password.length < 8) {
        errors.password = 'Password must be at least 8 characters.';
    }

    if (!values.passwordConfirmation) {
        errors.passwordConfirmation = 'Password confirmation is required.';
    } else if (values.password !== values.passwordConfirmation) {
        errors.passwordConfirmation = 'Password confirmation must match.';
    }

    return errors;
}

function errorBorder(message: string | undefined): string | undefined {
    return message
        ? 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20'
        : undefined;
}

function FieldError({ id, message }: { id: string; message?: string }) {
    if (!message) {
        return null;
    }

    return (
        <p id={id} className="text-xs text-destructive" aria-live="polite">
            {message}
        </p>
    );
}

function jsonHeaders(): HeadersInit {
    return {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': csrfToken(),
        'X-Requested-With': 'XMLHttpRequest',
    };
}

async function forgotPasswordErrorsFromResponse(response: Response): Promise<{
    fields: ForgotPasswordErrors;
    message: string;
}> {
    if (response.status === 419) {
        return {
            fields: {},
            message: 'Your session expired. Refresh the page and try again.',
        };
    }

    try {
        const payload = (await response.json()) as LaravelErrorResponse;
        const fieldMap: Record<string, ForgotPasswordField> = {
            email: 'email',
            otp: 'otp',
            password: 'password',
            password_confirmation: 'passwordConfirmation',
        };
        const fields: ForgotPasswordErrors = {};

        for (const [serverField, messages] of Object.entries(
            payload.errors ?? {},
        )) {
            const field = fieldMap[serverField];

            if (field && messages[0]) {
                fields[field] = messages[0];
            }
        }

        return {
            fields,
            message:
                Object.keys(fields).length === 0
                    ? (payload.message ??
                      'Could not complete the password reset. Please try again.')
                    : '',
        };
    } catch {
        return {
            fields: {},
            message: 'Could not complete the password reset. Please try again.',
        };
    }
}
