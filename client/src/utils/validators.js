import { z } from 'zod';

export const isValidEmail = (email = '') =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());

export const isValidImageFile = (file, maxSizeMB = 5) => {
  if (!file) return { valid: false, error: 'No file selected.' };
  const allowed = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
  ];
  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error: 'Please choose a JPEG, PNG, WEBP, or GIF image.',
    };
  }
  if (file.size > maxSizeMB * 1024 * 1024) {
    return {
      valid: false,
      error: `Image must be smaller than ${maxSizeMB}MB.`,
    };
  }
  return { valid: true, error: null };
};

export const passwordPolicySchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/^\S+$/, 'Password cannot contain spaces')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const getPasswordChecks = (password = '') => ({
  minLength: password.length >= 8,
  hasUpper: /[A-Z]/.test(password),
  hasLower: /[a-z]/.test(password),
  hasNumber: /[0-9]/.test(password),
});

export const getPasswordStrength = (password = '') => {
  const checks = getPasswordChecks(password);
  const score = Object.values(checks).filter(Boolean).length;
  const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
  return {
    checks,
    score,
    label: password ? labels[score] : 'Enter password',
    percent: (score / 4) * 100,
  };
};

export const applyServerErrors = (error, setError) => {
  if (!error?.errors || !Array.isArray(error.errors) || !setError) {
    return false;
  }

  let mapped = false;
  error.errors.forEach((item) => {
    if (item?.field && item?.message) {
      setError(item.field, { type: 'server', message: item.message });
      mapped = true;
    }
  });
  return mapped;
};

export const getFriendlyErrorMessage = (error) => {
  if (!error) return 'An unexpected error occurred.';
  if (error.status === 0) {
    return 'Network error: PawConnect server seems unreachable. Please check your connection.';
  }
  if (error.status === 403) {
    return error.message || 'You do not have permission to perform this action.';
  }
  if (error.status === 404) {
    return error.message || 'Requested resource was not found.';
  }
  if (error.status >= 500) {
    return 'Server hiccup! Please try again in a moment.';
  }
  return error.message || 'Something went wrong. Please try again.';
};

export const isValidPhone = (phone = '') => {
  const value = String(phone).trim();

  if (!value) return true;

  if (!/^\+?[0-9][0-9\s().-]*$/.test(value)) {
    return false;
  }

  const digits = value.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};

