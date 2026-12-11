import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  Building2,
  Check,
  Eye,
  EyeOff,
  HandHeart,
  Heart,
  Lock,
  Mail,
  MapPin,
  PawPrint,
  Phone,
  ShieldPlus,
  Stethoscope,
  User as UserIcon,
} from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout';
import PasswordStrengthMeter from '../components/auth/PasswordStrengthMeter';
import { Button, Input } from '../components/ui';
import { PUBLIC_USER_ROLES } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import {
  applyServerErrors,
  getFriendlyErrorMessage,
  isValidPhone,
  passwordPolicySchema,
} from '../utils/validators';
import { cn } from '../utils/cn';

const ROLE_ICONS = {
  owner: PawPrint,
  adopter: Heart,
  rescuer: ShieldPlus,
  vet: Stethoscope,
  shelter: Building2,
  donor: HandHeart,
};

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name cannot exceed 80 characters')
      .regex(/^[\p{L}\p{M} .'-]+$/u, 'Name can only contain letters, spaces, apostrophes, dots and hyphens'),

    email: z
      .string()
      .trim()
      .min(1, 'Email is required')
      .email('Please enter a valid email address'),

    role: z.enum([
      'owner',
      'adopter',
      'rescuer',
      'vet',
      'shelter',
      'donor',
    ]),

    phone: z
      .string()
      .trim()
      .max(25, 'Phone is too long')
      .refine(isValidPhone, 'Please enter a valid phone number')
      .optional(),

    city: z
      .string()
      .trim()
      .max(60, 'City cannot exceed 60 characters')
      .regex(/^[\p{L}\p{M} .'-]*$/u, 'Please enter a valid city')
      .optional(),

    area: z
      .string()
      .trim()
      .max(80, 'Area cannot exceed 80 characters')
      .regex(/^[\p{L}\p{M}0-9 .,'/#-]*$/u, 'Please enter a valid area')
      .optional(),

    password: passwordPolicySchema,

    confirmPassword: z
      .string()
      .min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
const RegisterPage = () => {
  const navigate = useNavigate();
  const { register: registerUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverBanner, setServerBanner] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      role: 'owner',
      phone: '',
      city: '',
      area: '',
      password: '',
      confirmPassword: '',
    },
  });

  const selectedRole = watch('role');
  const passwordValue = watch('password');

  const onSubmit = async (values) => {
    setServerBanner('');
    try {
      const { confirmPassword: _ignored, ...payload } = values;
      const createdUser = await registerUser(payload);

      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.65 },
        colors: ['#C8553D', '#7C9A82', '#E9A23B', '#F4C7B8'],
      });

      toast.success(`Welcome to PawConnect, ${createdUser.name}!`);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      applyServerErrors(error, setError);
      const msg = getFriendlyErrorMessage(error);
      setServerBanner(msg);
      toast.error(msg);
    }
  };

  return (
    <AuthLayout
      title="Join PawConnect"
      subtitle="Pick how you'd like to participate and start caring together."
      maxWidthClass="max-w-2xl"
      compact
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

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-2.5" noValidate>
        {/* Visual Role Selection Cards */}
        <div>
          <label className="mb-1 block text-sm font-bold text-ink-900">
            Choose Your Role <span className="text-danger">*</span>
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {PUBLIC_USER_ROLES.map((roleItem) => {
              const Icon = ROLE_ICONS[roleItem.value] || PawPrint;
              const active = selectedRole === roleItem.value;
              const needsVerification = ['vet', 'shelter'].includes(roleItem.value);
              return (
                <button
                  key={roleItem.value}
                  type="button"
                  onClick={() =>
                    setValue('role', roleItem.value, { shouldValidate: true })
                  }
                  className={cn(
                    'relative flex flex-col gap-0.5 rounded-xl border-[1.5px] p-2 text-left transition-all',
                    active
                      ? 'text-brand-700 bg-surface-2 shadow-soft-xs'
                      : 'border-line bg-surface hover:bg-brand-700'
                  )}
                >
                  <span
                    className={cn(
                      'absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full border-[1.5px]',
                      active
                        ? 'bg-brand-700 bg-brand-700 text-white'
                        : 'border-line text-transparent'
                    )}
                  >
                    <Check className="h-3 w-3" />
                  </span>
                  <div className="flex items-center gap-2 pr-6">
                    <Icon className="h-4 w-4 shrink-0 text-brand-700" />
                    <span className="text-sm font-extrabold text-ink">
                      {roleItem.label}
                    </span>
                  </div>
                  <p className="text-[11px] leading-tight text-ink-500">
                    {roleItem.shortDesc}
                  </p>
                  {needsVerification && (
                    <span className="mt-0.5 self-start rounded-full bg-[#fbeccb] px-2.5 py-0.5 text-[11px] font-bold text-[#7a5410]">
                      Needs verification
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {errors.role?.message && (
            <p className="mt-1.5 text-xs font-semibold text-danger">
              {errors.role.message}
            </p>
          )}
        </div>

        {/* Name & Email */}
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            label="Full Name"
            wrapperClassName="[&>label]:mb-1"
            className="!py-2"
            required
            placeholder="e.g., Aiman Farooq"
            leftIcon={<UserIcon className="h-4 w-4" />}
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Email Address"
            wrapperClassName="[&>label]:mb-1"
            className="!py-2"
            type="email"
            required
            placeholder="you@example.com"
            leftIcon={<Mail className="h-4 w-4" />}
            error={errors.email?.message}
            {...register('email')}
          />
        </div>

        {/* Phone, City & Area */}
        <div className="grid gap-2 sm:grid-cols-3">
          <Input
            label="Phone"
            wrapperClassName="[&>label]:mb-1"
            className="!py-2"
            placeholder="+92 300 1234567"
            leftIcon={<Phone className="h-4 w-4" />}
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="City"
            wrapperClassName="[&>label]:mb-1"
            className="!py-2"
            placeholder="Islamabad"
            leftIcon={<MapPin className="h-4 w-4" />}
            error={errors.city?.message}
            {...register('city')}
          />
          <Input
            label="Area / Sector"
            wrapperClassName="[&>label]:mb-1"
            className="!py-2"
            placeholder="F-10 / E-8"
            error={errors.area?.message}
            {...register('area')}
          />
        </div>

        {/* Passwords */}
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            label="Password"
            wrapperClassName="[&>label]:mb-1"
            className="!py-2"
            type={showPassword ? 'text' : 'password'}
            required
            placeholder="Min 8 chars, upper, lower, number"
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

          <Input
            label="Confirm Password"
            wrapperClassName="[&>label]:mb-1"
            className="!py-2"
            type={showConfirm ? 'text' : 'password'}
            required
            placeholder="Repeat password"
            leftIcon={<Lock className="h-4 w-4" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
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
        </div>

        <div className="-mt-1 [&>div]:!mt-0 [&>div]:!p-2 [&>div>div:last-child]:!mt-1.5"><PasswordStrengthMeter password={passwordValue} /></div>

        <Button
          type="submit"
          size="md"
          fullWidth
          loading={isSubmitting}
          leftIcon={<PawPrint className="h-4 w-4" />}
        >
          {isSubmitting ? 'Creating AccountÃ¢â‚¬Â¦' : 'Create an account'}
        </Button>
      </form>

      <p className="mt-2 text-center text-xs text-ink-700">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-extrabold text-brand-500 hover:underline"
        >
          Sign in here
        </Link>
      </p>
    </AuthLayout>
  );
};

export default RegisterPage;

