import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCircle2, Mail, Send } from 'lucide-react';
import api from '../api/axios';
import AuthLayout from '../components/layout/AuthLayout';
import { Button, Input } from '../components/ui';
import { IMAGES } from '../constants/images';
import {
  applyServerErrors,
  getFriendlyErrorMessage,
} from '../utils/validators';

const forgotSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
});

const ForgotPasswordPage = () => {
  const [submitted, setSubmitted] = useState(false);
  const [devResetInfo, setDevResetInfo] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values) => {
    try {
      const res = await api.post('/auth/forgot-password', values);
      setDevResetInfo(res.data?.data || null);
      setSubmitted(true);
      toast.success('Reset instructions prepared!');
    } catch (error) {
      applyServerErrors(error, setError);
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  return (
    <AuthLayout
      title="Forgot Password?"
      subtitle="Enter your email and we'll generate a secure 15-minute reset link."
      image={IMAGES.CAT_RAGDOLL}
    >
      {submitted ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-success/35 bg-success-50 p-5 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-success-700" />
            <h2 className="font-display text-lg font-bold text-ink-900">
              Check your inbox
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-700">
              If an active PawConnect account matches that email, a reset link
              has been logged and sent.
            </p>
          </div>

          {devResetInfo?.resetToken && (
            <div className="rounded-2xl border border-accent-500/40 bg-accent-50 p-4 text-xs">
              <p className="font-extrabold text-ink-900">
                Development Simulated Email Link:
              </p>
              <p className="mt-1 break-all text-ink-700">
                {devResetInfo.resetUrl}
              </p>
              <Link
                to={`/reset-password/${devResetInfo.resetToken}`}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl text-brand-500 px-3.5 py-2 font-bold bg-ivory hover:bg-brand-700"
              >
                Open Reset Password Page
              </Link>
            </div>
          )}

          <Link to="/login" className="block">
            <Button
              variant="outline"
              fullWidth
              leftIcon={<ArrowLeft className="h-4 w-4" />}
            >
              Return to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <Input
            label="Registered Email"
            type="email"
            required
            placeholder="you@example.com"
            leftIcon={<Mail className="h-4 w-4" />}
            error={errors.email?.message}
            {...register('email')}
          />

          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={isSubmitting}
            leftIcon={<Send className="h-4 w-4" />}
          >
            {isSubmitting ? 'Sending Link…' : 'Send Reset Link'}
          </Button>

          <p className="text-center text-sm text-ink-700">
            Remembered your password?{' '}
            <Link
              to="/login"
              className="font-extrabold text-brand-500 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
};

export default ForgotPasswordPage;

