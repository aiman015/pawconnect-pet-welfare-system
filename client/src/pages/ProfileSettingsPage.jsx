import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  Bell,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import PageTransition from '../components/common/PageTransition';
import PasswordStrengthMeter from '../components/auth/PasswordStrengthMeter';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  FileUpload,
  Input,
  Textarea,
} from '../components/ui';
import { ROLE_LABELS } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { resolveMediaUrl } from '../utils/media';
import {
  applyServerErrors,
  firstFormError,
  getFriendlyErrorMessage,
  passwordPolicySchema,
  personNameField,
  phoneField,
} from '../utils/validators';

const placeField = (label, max) =>
  z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters`)
    .refine(
      (v) => !v || /^[\p{L}\p{N}][\p{L}\p{N}\s.,/#'()-]*$/u.test(v),
      `${label} contains characters that are not allowed`
    );

const profileSchema = z.object({
  name: personNameField('Full name'),
  phone: phoneField(),
  city: placeField('City', 60),
  area: placeField('Area', 80),
  bio: z.string().trim().max(500, 'Bio cannot exceed 500 characters'),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordPolicySchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'New passwords do not match',
  })
  .refine((data) => !data.currentPassword || data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'New password must be different from your current password',
  });

const NOTIFICATION_TOGGLES = [
  {
    key: 'careReminders',
    label: 'Care & Vaccination Reminders',
    desc: 'Daily feeding, deworming, and overdue task alerts',
  },
  {
    key: 'rescueAlerts',
    label: 'Nearby Rescue Alerts',
    desc: 'Urgent stray & injured animal reports in your city',
  },
  {
    key: 'adoptionUpdates',
    label: 'Adoption & Foster Updates',
    desc: 'Compatibility matches and shelter responses',
  },
  {
    key: 'emailAlerts',
    label: 'Email Digests',
    desc: 'Weekly summary of community welfare activity',
  },
];

const ProfileSettingsPage = () => {
  const { user, updateProfile, changePassword } = useAuth();
  const [avatarFile, setAvatarFile] = useState(null);
  // true after "Remove" is pressed on the saved profile picture
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [notifications, setNotifications] = useState({
    emailAlerts: true,
    careReminders: true,
    rescueAlerts: true,
    adoptionUpdates: true,
  });

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    watch: watchProfile,
    setError: setProfileError,
    formState: { errors: profileErrors, isSubmitting: savingProfile },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: '',
      phone: '',
      city: '',
      area: '',
      bio: '',
    },
  });

  const {
    register: registerPass,
    handleSubmit: handlePassSubmit,
    reset: resetPass,
    watch: watchPass,
    setError: setPassError,
    formState: { errors: passErrors, isSubmitting: savingPass },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (user) {
      resetProfile({
        name: user.name || '',
        phone: user.phone || '',
        city: user.city || '',
        area: user.area || '',
        bio: user.bio || '',
      });
      setNotifications({
        emailAlerts: user.notifications?.emailAlerts ?? true,
        careReminders: user.notifications?.careReminders ?? true,
        rescueAlerts: user.notifications?.rescueAlerts ?? true,
        adoptionUpdates: user.notifications?.adoptionUpdates ?? true,
      });
    }
  }, [user, resetProfile]);

  const bioValue = watchProfile('bio');
  const newPasswordValue = watchPass('newPassword');
  const savedAvatarUrl = resolveMediaUrl(user?.avatar) || null;
  const previewAvatarUrl = avatarRemoved ? null : savedAvatarUrl;

  const handleAvatarChange = (file) => {
    if (file instanceof File) {
      setAvatarFile(file);
      setAvatarRemoved(false);
      return;
    }
    setAvatarFile(null);
    setAvatarRemoved(Boolean(savedAvatarUrl));
  };

  const onSaveProfile = async (values) => {
    try {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('phone', values.phone || '');
      formData.append('city', values.city || '');
      formData.append('area', values.area || '');
      formData.append('bio', values.bio || '');
      formData.append('notifications', JSON.stringify(notifications));
      if (avatarFile instanceof File) {
        formData.append('avatar', avatarFile);
      } else if (avatarRemoved) {
        formData.append('removeAvatar', 'true');
      }

      await updateProfile(formData);
      const message =
        avatarFile instanceof File
          ? 'Profile and picture updated!'
          : avatarRemoved
          ? 'Profile updated and picture removed.'
          : 'Profile updated successfully!';
      setAvatarFile(null);
      setAvatarRemoved(false);
      toast.success(message);
    } catch (error) {
      applyServerErrors(error, setProfileError);
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  const onChangePassword = async (values) => {
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      resetPass();
      toast.success('Password changed successfully!');
    } catch (error) {
      applyServerErrors(error, setPassError);
      toast.error(getFriendlyErrorMessage(error));
    }
  };

  const onInvalid = (formErrors) => {
    toast.error(firstFormError(formErrors) || 'Please fix the highlighted fields.');
  };

  const toggleNotification = (key) => {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <Badge variant="brand" className="mb-2">
          Account Preferences
        </Badge>
        <h1 className="font-display text-3xl font-bold text-ink-900">
          Profile &amp; Settings
        </h1>
        <p className="mt-1 text-sm text-ink-700">
          Update your contact details, profile photo, notification preferences,
          and password.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Avatar
                key={previewAvatarUrl || 'initials'}
                src={previewAvatarUrl || undefined}
                name={user?.name}
                size="lg"
              />
              <div>
                <h2 className="font-display text-xl font-bold text-ink-900">
                  {user?.name}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Badge variant="success" size="sm">
                    {ROLE_LABELS[user?.role] || user?.role}
                  </Badge>
                  {user?.isVerified && (
                    <Badge variant="done" size="sm">
                      <ShieldCheck className="h-3 w-3" />
                      Verified
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </CardHeader>

          <CardBody>
            <form
              onSubmit={handleProfileSubmit(onSaveProfile, onInvalid)}
              className="space-y-4"
              noValidate
            >
              <FileUpload
                label="Profile Photo"
                helperText="Upload a new photo (PNG, JPG, WEBP up to 5MB)"
                value={avatarFile || previewAvatarUrl}
                onChange={handleAvatarChange}
                changeLabel="Change Picture"
                removeLabel="Remove Picture"
                cropAspect={1}
              />
              {avatarRemoved && !avatarFile && (
                <p className="rounded-xl bg-accent-50 px-3 py-2 text-xs font-semibold text-ink-900">
                  Your profile picture will be removed when you press{' '}
                  <strong>Save Profile Changes</strong>. Your initials will be
                  shown instead.
                </p>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  required
                  leftIcon={<UserIcon className="h-4 w-4" />}
                  error={profileErrors.name?.message}
                  {...registerProfile('name')}
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  inputMode="tel"
                  placeholder="+92 300 1234567"
                  leftIcon={<Phone className="h-4 w-4" />}
                  error={profileErrors.phone?.message}
                  {...registerProfile('phone')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="City"
                  placeholder="Islamabad"
                  leftIcon={<MapPin className="h-4 w-4" />}
                  error={profileErrors.city?.message}
                  {...registerProfile('city')}
                />
                <Input
                  label="Area / Sector"
                  placeholder="E-8 / F-10"
                  error={profileErrors.area?.message}
                  {...registerProfile('area')}
                />
              </div>

              <Textarea
                label="About You & Your Pets"
                rows={3}
                maxLength={500}
                value={bioValue}
                placeholder="Share a little about your pets, rescue work, or clinic..."
                error={profileErrors.bio?.message}
                {...registerProfile('bio')}
              />

              {/* Notification Preferences */}
              <div className="rounded-2xl border border-ink-700/10 bg-surface-2/50 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Bell className="h-4 w-4 text-brand-500" />
                  <h3 className="font-display text-base font-bold text-ink-900">
                    Notification Preferences
                  </h3>
                </div>
                <div className="space-y-2.5">
                  {NOTIFICATION_TOGGLES.map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-start justify-between gap-3 rounded-xl bg-ivory px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-extrabold text-ink-900">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-ink-700">{item.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={Boolean(notifications[item.key])}
                        onChange={() => toggleNotification(item.key)}
                        className="mt-1 h-4 w-4 rounded accent-brand-500"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                fullWidth
                loading={savingProfile}
                leftIcon={<Save className="h-4 w-4" />}
              >
                {savingProfile ? 'Saving Changes…' : 'Save Profile Changes'}
              </Button>
            </form>
          </CardBody>
        </Card>

        {/* Change Password */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <div>
                <h2 className="font-display text-xl font-bold text-ink-900">
                  Change Password
                </h2>
                <p className="mt-0.5 text-xs text-ink-700">
                  Keep your account protected with a strong password.
                </p>
              </div>
            </CardHeader>

            <CardBody>
              <form
                onSubmit={handlePassSubmit(onChangePassword, onInvalid)}
                className="space-y-4"
                noValidate
              >
                <Input
                  label="Current Password"
                  type={showCurrent ? 'text' : 'password'}
                  required
                  leftIcon={<Lock className="h-4 w-4" />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowCurrent((p) => !p)}
                      aria-label="Toggle current password visibility"
                      className="text-ink-700 hover:text-ink-900"
                    >
                      {showCurrent ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  }
                  error={passErrors.currentPassword?.message}
                  {...registerPass('currentPassword')}
                />

                <Input
                  label="New Password"
                  type={showNew ? 'text' : 'password'}
                  required
                  leftIcon={<Lock className="h-4 w-4" />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowNew((p) => !p)}
                      aria-label="Toggle new password visibility"
                      className="text-ink-700 hover:text-ink-900"
                    >
                      {showNew ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  }
                  error={passErrors.newPassword?.message}
                  {...registerPass('newPassword')}
                />

                <Input
                  label="Confirm New Password"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  leftIcon={<Lock className="h-4 w-4" />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowConfirm((p) => !p)}
                      aria-label="Toggle confirm password visibility"
                      className="text-ink-700 hover:text-ink-900"
                    >
                      {showConfirm ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  }
                  error={passErrors.confirmPassword?.message}
                  {...registerPass('confirmPassword')}
                />

                <PasswordStrengthMeter password={newPasswordValue} />

                <Button
                  type="submit"
                  variant="secondary"
                  fullWidth
                  loading={savingPass}
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                >
                  {savingPass ? 'Updating Password…' : 'Update Password'}
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card variant="subtle" padding="p-5">
            <h3 className="font-display text-base font-bold text-ink-900">
              Account Email &amp; Role
            </h3>
            <p className="mt-1 text-xs text-ink-700">
              Email: <strong className="text-ink-900">{user?.email}</strong>
            </p>
            <p className="mt-1 text-xs text-ink-700">
              Assigned Role:{' '}
              <strong className="text-ink-900">
                {ROLE_LABELS[user?.role] || user?.role}
              </strong>
            </p>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
};

export default ProfileSettingsPage;

