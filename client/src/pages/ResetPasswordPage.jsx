import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import api from '../api/axios';
import AuthLayout from '../components/layout/AuthLayout';
import PasswordStrengthMeter from '../components/auth/PasswordStrengthMeter';
import { Button, Input } from '../components/ui';
import { IMAGES } from '../constants/images';
import { useAuth } from '../hooks/useAuth';
import {
  applyServerErrors,
  getFriendlyErrorMessage,
  passwordPolicySchema,
} from '../utils/validators';

const resetSchema = z
  .object({
    password: passwordPolicySchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const passwordValue = watch('password');

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await api.post(`/auth/reset-password/${token}`, {
        password: values.password,
      });
      const { user, token: freshToken } = res.data.data;
      setSession(user, freshToken);
      toast.success('Password updated! You are now signed in.');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      applyServerErrors(error, setError);
      const msg = getFriendlyErrorMessage(error);
      setServerError(msg);
      toast.error(msg);
    }
  };

  return (
    <AuthLayout
      title="Set a New Password"
      subtitle="Choose a strong new password to protect your PawConnect account."
      image={IMAGES.PORTRAIT_DOG_BEAGLE}
    >
      {serverError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger-50 p-3.5 text-xs font-bold text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="New Password"
          type={showPass ? 'text' : 'password'}
          required
          placeholder="Min 8 chars, upper, lower, number"
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowPass((p) => !p)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="text-ink-700 hover:text-ink-900"
            >
              {showPass ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          }
          error={errors.password?.message}
          {...register('password')}
        />

        <Input
          label="Confirm New Password"
          type={showConfirm ? 'text' : 'password'}
          required
          placeholder="Repeat new password"
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowConfirm((p) => !p)}
              aria-label={showConfirm ? 'Hide password' : 'Show password'}
              className="text-ink-700 hover:text-ink-900"
            >
              {showConfirm ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          }
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <PasswordStrengthMeter password={passwordValue} />

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={isSubmitting}
          leftIcon={<CheckCircle2 className="h-4 w-4" />}
        >
          {isSubmitting ? 'Updating Password…' : 'Update & Sign In'}
        </Button>

        <p className="text-center text-sm text-ink-700">
          Link expired?{' '}
          <Link
            to="/forgot-password"
            className="font-extrabold text-brand-500 hover:underline"
          >
            Request a new reset link
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default ResetPasswordPage;

