import { z } from 'zod';

/* ------------------------------------------------------------------ */
/*  Basic checks                                                       */
/* ------------------------------------------------------------------ */

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export const isValidEmail = (email = '') => {
  const value = String(email).trim();
  if (!value || value.length > 120) return false;
  if (value.includes('..')) return false;
  return EMAIL_PATTERN.test(value);
};

/**
 * Accepts Pakistani mobile numbers (0300 1234567, +92 300 1234567,
 * 0092 300 1234567), Pakistani landlines with area code (051 2345678,
 * 042 35761234), short emergency numbers (1122, 15) and international
 * numbers written with + and a country code. Spaces, dashes, dots and
 * brackets are allowed as separators only.
 */
export const isValidPhone = (phone = '') => {
  const raw = String(phone).trim();
  // Empty = no phone given. Whether a phone is required is checked separately
  // (phoneField, Vet Console, Register page), so an empty value passes here.
  if (!raw) return true;
  if (!/^[+\d][\d\s().-]*$/.test(raw)) return false;

  const digits = raw.replace(/[^\d]/g, '');
  const hasPlus = raw.startsWith('+');

  // Pakistani mobile: 03XX XXXXXXX (11 digits) or 92 3XX XXXXXXX
  if (/^03\d{9}$/.test(digits)) return true;
  if (/^(92|0092)3\d{9}$/.test(digits)) return true;

  // Pakistani landline: 0 + area code + number (10 or 11 digits)
  if (/^0[1-9]\d{8,9}$/.test(digits) && !digits.startsWith('03')) return true;
  if (/^(92|0092)[1-9]\d{8,9}$/.test(digits) && !/^(92|0092)3/.test(digits)) {
    return true;
  }

  // UAN / toll-free numbers such as 111-123-456 or 0800-12345
  if (/^111\d{6}$/.test(digits) || /^0800\d{5}$/.test(digits)) return true;

  // International numbers must start with + and a country code
  if (hasPlus && /^[1-9]\d{7,14}$/.test(digits)) return true;

  return false;
};

export const PHONE_HINT = 'e.g. 0300 1234567 or +92 300 1234567';
export const PHONE_ERROR = `Enter a valid phone number (${PHONE_HINT}).`;
export const EMAIL_ERROR = 'Enter a valid email address (e.g. name@example.com).';

/* Letters (any language), spaces and common name punctuation only. */
const PERSON_NAME_PATTERN = /^[\p{L}][\p{L}\p{M}\s.'-]*$/u;

/* ------------------------------------------------------------------ */
/*  Date helpers (all work on local yyyy-mm-dd strings)                */
/* ------------------------------------------------------------------ */

const pad = (n) => String(n).padStart(2, '0');

export const toLocalDateInput = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const toLocalDateTimeInput = (date = new Date()) =>
  `${toLocalDateInput(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const todayInput = () => toLocalDateInput(new Date());
export const nowDateTimeInput = () => toLocalDateTimeInput(new Date());

const parseDateInput = (value) => {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(y, m - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
};

const parseDateTimeInput = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const isValidDateInput = (value) => Boolean(parseDateInput(value));

/* ------------------------------------------------------------------ */
/*  Reusable zod fields                                                */
/* ------------------------------------------------------------------ */

export const requiredText = (label, { min = 1, max = 120 } = {}) =>
  z
    .string({ required_error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} cannot exceed ${max} characters.`);

export const optionalText = (label, max = 120) =>
  z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters.`)
    .optional()
    .or(z.literal(''));

export const personNameField = (label = 'Name', { required = true } = {}) => {
  const base = z
    .string()
    .trim()
    .max(80, `${label} cannot exceed 80 characters.`)
    .refine(
      (v) => !v || PERSON_NAME_PATTERN.test(v),
      `${label} can only contain letters, spaces, dots, apostrophes and hyphens.`
    );
  if (!required) return base.optional().or(z.literal(''));
  return base
    .refine((v) => v.length > 0, `${label} is required.`)
    .refine((v) => v.length === 0 || v.length >= 2, `${label} must be at least 2 characters.`);
};

export const phoneField = ({ required = false, label = 'Phone number' } = {}) =>
  z
    .string()
    .trim()
    .max(25, `${label} cannot exceed 25 characters.`)
    .refine((v) => !required || v.length > 0, `${label} is required.`)
    .refine((v) => !v || isValidPhone(v), PHONE_ERROR);

export const emailField = ({ required = false, label = 'Email' } = {}) =>
  z
    .string()
    .trim()
    .max(120, `${label} cannot exceed 120 characters.`)
    .refine((v) => !required || v.length > 0, `${label} is required.`)
    .refine((v) => !v || isValidEmail(v), EMAIL_ERROR);

/**
 * Number typed into an <input>. Empty is allowed unless required.
 * Rejects negative values, non-numbers and values outside [min, max].
 */
export const numberField = (
  label,
  { required = false, min = 0, max = 1_000_000, integer = false } = {}
) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => (v === undefined || v === null ? '' : String(v).trim()))
    .refine((v) => !required || v !== '', `${label} is required.`)
    .refine((v) => v === '' || /^-?\d+(\.\d+)?$/.test(v), `${label} must be a number.`)
    .refine((v) => v === '' || Number(v) >= 0, `${label} cannot be negative.`)
    .refine(
      (v) => v === '' || Number(v) >= min,
      `${label} must be at least ${min}.`
    )
    .refine(
      (v) => v === '' || Number(v) <= max,
      `${label} cannot be more than ${max.toLocaleString()}.`
    )
    .refine(
      (v) => !integer || v === '' || Number.isInteger(Number(v)),
      `${label} must be a whole number.`
    );

/** yyyy-mm-dd date. `when` can be 'past' (today or earlier), 'future' (today or later) or 'any'. */
export const dateField = (
  label,
  { required = false, when = 'any', minYear = 1990 } = {}
) =>
  z
    .string()
    .trim()
    .refine((v) => !required || v.length > 0, `${label} is required.`)
    .refine((v) => !v || isValidDateInput(v), `${label} is not a valid date.`)
    .refine(
      (v) => !v || (parseDateInput(v)?.getFullYear() || 0) >= minYear,
      `${label} cannot be before ${minYear}.`
    )
    .refine(
      (v) => !v || when !== 'past' || v <= todayInput(),
      `${label} cannot be in the future.`
    )
    .refine(
      (v) => !v || when !== 'future' || v >= todayInput(),
      `${label} cannot be in the past.`
    );

/** datetime-local value. `when` = 'past' blocks future times, 'future' blocks past ones. */
export const dateTimeField = (
  label,
  { required = true, when = 'any', maxDaysBack = 3650 } = {}
) =>
  z
    .string()
    .trim()
    .refine((v) => !required || v.length > 0, `${label} is required.`)
    .refine((v) => !v || Boolean(parseDateTimeInput(v)), `${label} is not a valid date and time.`)
    .refine((v) => {
      if (!v || when !== 'past') return true;
      // one minute of grace for clock drift
      return parseDateTimeInput(v).getTime() <= Date.now() + 60_000;
    }, `${label} cannot be in the future.`)
    .refine((v) => {
      if (!v || when !== 'future') return true;
      return parseDateTimeInput(v).getTime() > Date.now();
    }, `${label} must be in the future.`)
    .refine((v) => {
      if (!v) return true;
      const limit = Date.now() - maxDaysBack * 24 * 60 * 60 * 1000;
      return parseDateTimeInput(v).getTime() >= limit;
    }, `${label} is too far in the past.`);

export const timeField = (label = 'Time', { required = true } = {}) =>
  z
    .string()
    .trim()
    .refine((v) => !required || v.length > 0, `${label} is required.`)
    .refine(
      (v) => !v || /^([01]\d|2[0-3]):([0-5]\d)$/.test(v),
      `${label} must be a valid time.`
    );

/** Free text that must contain real words, not only spaces or symbols. */
export const meaningfulText = (label, { min = 10, max = 1000, required = true } = {}) =>
  z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters.`)
    .refine((v) => !required || v.length > 0, `${label} is required.`)
    .refine(
      (v) => (!required && v.length === 0) || v.length >= min,
      `${label} must be at least ${min} characters.`
    )
    .refine(
      (v) => (!required && v.length === 0) || /[\p{L}\p{N}]/u.test(v),
      `${label} must contain letters or numbers.`
    );

export const urlField = ({ required = false, label = 'Website' } = {}) =>
  z
    .string()
    .trim()
    .max(300, `${label} is too long.`)
    .refine((v) => !required || v.length > 0, `${label} is required.`)
    .refine((v) => {
      if (!v) return true;
      try {
        const url = new URL(v);
        return url.protocol === 'https:' || url.protocol === 'http:';
      } catch {
        return false;
      }
    }, `${label} must be a full link starting with https://`);

/* ------------------------------------------------------------------ */
/*  Time formatting                                                    */
/* ------------------------------------------------------------------ */

/** "14:05" -> "2:05 PM". Returns the input unchanged if it is not HH:mm. */
export const formatTime12h = (hhmm) => {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ''));
  if (!match) return hhmm || '';
  let hours = Number(match[1]);
  const minutes = match[2];
  if (hours > 23 || Number(minutes) > 59) return hhmm;
  const period = hours >= 12 ? 'PM' : 'AM';
  hours %= 12;
  if (hours === 0) hours = 12;
  return `${hours}:${minutes} ${period}`;
};

/* ------------------------------------------------------------------ */
/*  Files                                                              */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/*  Passwords                                                          */
/* ------------------------------------------------------------------ */

export const passwordPolicySchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password cannot exceed 128 characters')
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

/* ------------------------------------------------------------------ */
/*  Server errors                                                      */
/* ------------------------------------------------------------------ */

/**
 * Maps backend validation errors [{ field, message }] onto react-hook-form fields.
 * Returns true if at least one field error was mapped.
 */
export const applyServerErrors = (error, setError) => {
  if (!error?.errors || !Array.isArray(error.errors) || !setError) {
    return false;
  }

  let mapped = false;
  error.errors.forEach((item) => {
    if (item?.field && item?.message) {
      try {
        setError(item.field, { type: 'server', message: item.message });
        mapped = true;
      } catch {
        // field is not part of this form; the toast still shows the message
      }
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
  if (error.status === 413) {
    return 'That file is too large. Please choose a smaller image.';
  }
  if (error.status === 422 || error.status === 400) {
    const first = Array.isArray(error.errors) ? error.errors[0]?.message : '';
    return first || error.message || 'Please check the highlighted fields.';
  }
  if (error.status >= 500) {
    return 'Server hiccup! Please try again in a moment.';
  }
  return error.message || 'Something went wrong. Please try again.';
};

/** Shows the first validation message when a form is submitted with errors. */
export const firstFormError = (errors) => {
  const walk = (node) => {
    if (!node || typeof node !== 'object') return null;
    if (typeof node.message === 'string' && node.message) return node.message;
    for (const value of Object.values(node)) {
      const found = walk(value);
      if (found) return found;
    }
    return null;
  };
  return walk(errors);
};
