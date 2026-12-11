import { body } from 'express-validator';

/**
 * Same rules as client/src/utils/validators.js so the browser and the
 * server agree on what a valid phone number, email or date is.
 */

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export const isValidEmail = (email = '') => {
  const value = String(email).trim();
  if (!value || value.length > 120 || value.includes('..')) return false;
  return EMAIL_PATTERN.test(value);
};

export const isValidPhone = (phone = '') => {
  const raw = String(phone).trim();
  if (!raw) return false;
  if (!/^[+\d][\d\s().-]*$/.test(raw)) return false;

  const digits = raw.replace(/[^\d]/g, '');
  const hasPlus = raw.startsWith('+');

  if (/^03\d{9}$/.test(digits)) return true;
  if (/^(92|0092)3\d{9}$/.test(digits)) return true;
  if (/^0[1-9]\d{8,9}$/.test(digits) && !digits.startsWith('03')) return true;
  if (/^(92|0092)[1-9]\d{8,9}$/.test(digits) && !/^(92|0092)3/.test(digits)) {
    return true;
  }
  if (/^111\d{6}$/.test(digits) || /^0800\d{5}$/.test(digits)) return true;
  if (hasPlus && /^[1-9]\d{7,14}$/.test(digits)) return true;
  return false;
};

export const isValidHttpUrl = (value = '') => {
  try {
    const url = new URL(String(value).trim());
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

export const PHONE_MESSAGE =
  'Enter a valid phone number (e.g. 0300 1234567 or +92 300 1234567).';
export const EMAIL_MESSAGE = 'Enter a valid email address.';

const parseDate = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const endOfToday = () => {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
};

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

/* ---------------- express-validator rule builders ---------------- */

export const phoneRule = (field, { required = false, label = 'Phone number' } = {}) => {
  const chain = body(field);
  if (!required) chain.optional({ values: 'falsy' });
  else chain.trim().notEmpty().withMessage(`${label} is required.`).bail();
  return chain
    .trim()
    .isLength({ max: 25 })
    .withMessage(`${label} cannot exceed 25 characters.`)
    .bail()
    .custom((value) => isValidPhone(value))
    .withMessage(PHONE_MESSAGE);
};

export const emailRule = (field, { required = false, label = 'Email' } = {}) => {
  const chain = body(field);
  if (!required) chain.optional({ values: 'falsy' });
  else chain.trim().notEmpty().withMessage(`${label} is required.`).bail();
  return chain
    .trim()
    .custom((value) => isValidEmail(value))
    .withMessage(EMAIL_MESSAGE);
};

/** Date that has already happened (birthdays, sightings, checkups). */
export const pastDateRule = (field, label = 'Date') =>
  body(field)
    .optional({ values: 'falsy' })
    .custom((value) => {
      const date = parseDate(value);
      if (!date) throw new Error(`${label} is not a valid date.`);
      // one minute of grace for clock drift between browser and server
      if (date.getTime() > Math.max(endOfToday().getTime(), Date.now() + 60_000)) {
        throw new Error(`${label} cannot be in the future.`);
      }
      if (date.getFullYear() < 1980) {
        throw new Error(`${label} is too far in the past.`);
      }
      return true;
    });

/** Date-time that must not be later than now (incident or sighting time). */
export const notFutureDateTimeRule = (field, label = 'Date and time') =>
  body(field)
    .optional({ values: 'falsy' })
    .custom((value) => {
      const date = parseDate(value);
      if (!date) throw new Error(`${label} is not a valid date and time.`);
      if (date.getTime() > Date.now() + 5 * 60_000) {
        throw new Error(`${label} cannot be in the future.`);
      }
      return true;
    });

/** Date that must be today or later (events, deadlines, due dates). */
export const futureDateRule = (field, label = 'Date', { required = false } = {}) => {
  const chain = body(field);
  if (!required) chain.optional({ values: 'falsy' });
  else chain.notEmpty().withMessage(`${label} is required.`).bail();
  return chain.custom((value) => {
    const date = parseDate(value);
    if (!date) throw new Error(`${label} is not a valid date.`);
    if (date.getTime() < startOfToday().getTime()) {
      throw new Error(`${label} cannot be in the past.`);
    }
    return true;
  });
};

export const nonNegativeNumberRule = (field, label, { max = 1_000_000, required = false } = {}) => {
  const chain = body(field);
  if (!required) chain.optional({ values: 'null' });
  return chain
    .custom((value) => {
      if (value === '' || value === undefined || value === null) {
        if (required) throw new Error(`${label} is required.`);
        return true;
      }
      const num = Number(value);
      if (!Number.isFinite(num)) throw new Error(`${label} must be a number.`);
      if (num < 0) throw new Error(`${label} cannot be negative.`);
      if (num > max) throw new Error(`${label} cannot be more than ${max}.`);
      return true;
    });
};

export const urlRule = (field, label = 'Website') =>
  body(field)
    .optional({ values: 'falsy' })
    .trim()
    .custom((value) => isValidHttpUrl(value))
    .withMessage(`${label} must be a full link starting with https://`);

/**
 * Contact details sent as a JSON string inside multipart forms
 * (rescue reports and lost & found posts). Phone is required.
 */
export const jsonContactRule = (field, { phoneRequired = true } = {}) =>
  body(field)
    .optional()
    .custom((value) => {
      let contact = value;
      if (typeof value === 'string') {
        try {
          contact = JSON.parse(value);
        } catch {
          throw new Error('Contact details are not in a valid format.');
        }
      }
      if (!contact || typeof contact !== 'object') return true;
      const phone = String(contact.phone || '').trim();
      const email = String(contact.email || '').trim();
      if (phoneRequired && !phone) throw new Error('Contact phone is required.');
      if (phone && !isValidPhone(phone)) throw new Error(PHONE_MESSAGE);
      if (email && !isValidEmail(email)) throw new Error(EMAIL_MESSAGE);
      return true;
    });
