import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Sparkles,
} from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import { Button, Input } from '../components/ui';
import { IMAGES } from '../constants/images';
import { useAuth } from '../hooks/useAuth';
import {
  applyServerErrors,
  getFriendlyErrorMessage,
} from '../utils/validators';

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const DEMO_ACCOUNTS = [
  { role: 'Owner', email: 'owner@pawconnect.com', pass: 'Owner@123' },
  { role: 'Adopter', email: 'adopter@pawconnect.com', pass: 'Adopter@123' },
  { role: 'Rescuer', email: 'rescuer@pawconnect.com', pass: 'Rescuer@123' },
  { role: 'Volunteer', email: 'volunteer@pawconnect.com', pass: 'Volunteer@123' },
  { role: 'Vet', email: 'vet@pawconnect.com', pass: 'Vet@1234' },
  { role: 'Shelter', email: 'shelter@pawconnect.com', pass: 'Shelter@123' },
  { role: 'Donor', email: 'donor@pawconnect.com', pass: 'Donor@123' },
  { role: 'Admin', email: 'admin@pawconnect.com', pass: 'Admin@123' },
];

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverBanner, setServerBanner] = useState('');
  const [showDemos, setShowDemos] = useState(false);

  const redirectPath = location.state?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerBanner('');
    try {
      const loggedUser = await login(values);
      toast.success(`Welcome back, ${loggedUser.name}!`);
      navigate(redirectPath, { replace: true });
    } catch (error) {
      applyServerErrors(error, setError);
      const msg = getFriendlyErrorMessage(error);
      setServerBanner(msg);
      toast.error(msg);
    }
  };

  const fillDemo = (demo) => {
    setValue('email', demo.email, { shouldValidate: true });
    setValue('password', demo.pass, { shouldValidate: true });
    setServerBanner('');
    toast(`Filled ${demo.role} demo credentials`, { icon: '🐾' });
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to check your pets, reminders, rescues, and messages."
      image={IMAGES.HERO_DOG}
      tagline="Every pet deserves timely care, love, and a safety net."
    >
      {serverBanner && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger-50 p-3.5 text-xs font-bold text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverBanner}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Email Address"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <div>
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="current-password"
            placeholder="Enter your password"
            leftIcon={<Lock className="h-4 w-4" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="text-ink-700 hover:text-ink-900"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="mt-2 flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-bold text-brand-500 hover:underline"
            >
              Forgot your password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={isSubmitting}
          leftIcon={<KeyRound className="h-4 w-4" />}
        >
          {isSubmitting ? 'Signing in…' : 'Sign In'}
        </Button>
      </form>

      {/* Optional Demo Quick-Fill for Semester Project Testing */}
      <div className="mt-6 rounded-2xl border border-ink-700/12 bg-surface-2/60 p-3.5">
        <button
          type="button"
          onClick={() => setShowDemos((prev) => !prev)}
          className="flex w-full items-center justify-between text-xs font-extrabold text-ink-900"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 bg-brand-500" />
            Demo Role Accounts (click to autofill)
          </span>
          <span className="text-brand-500">{showDemos ? 'Hide' : 'Show'}</span>
        </button>

        {showDemos && (
          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {DEMO_ACCOUNTS.map((demo) => (
              <button
                key={demo.role}
                type="button"
                onClick={() => fillDemo(demo)}
                className="rounded-xl border border-ink-700/15 bg-ivory px-2.5 py-1.5 text-xs font-bold text-ink-900 transition hover:border-brand-500 hover:bg-brand-50"
              >
                {demo.role}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-sm text-ink-700">
        New to PawConnect?{' '}
        <Link
          to="/register"
          className="font-extrabold text-brand-500 hover:underline"
        >
          Create a free account
        </Link>
      </p>
    </AuthLayout>
  );
};

export default LoginPage;

