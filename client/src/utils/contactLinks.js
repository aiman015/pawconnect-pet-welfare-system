/**
 * Links for contacting a person by phone, WhatsApp, SMS or email.
 * Pakistani numbers are converted to international format for WhatsApp:
 *   0300 1112233  ->  923001112233
 *   +92 300 1112233 / 0092 300 1112233  ->  923001112233
 */

const digitsOnly = (value = '') => String(value).replace(/[^\d]/g, '');

/** Number in international digits (no +), or '' if it cannot be used. */
export const toInternationalDigits = (phone = '') => {
  const raw = String(phone).trim();
  let digits = digitsOnly(raw);
  if (!digits) return '';
  if (digits.startsWith('0092')) digits = digits.slice(2);
  else if (digits.startsWith('0') && !raw.startsWith('+')) digits = `92${digits.slice(1)}`;
  return digits.length >= 10 && digits.length <= 15 ? digits : '';
};

/** tel: link that works on phones (and on computers with a calling app). */
export const getTelHref = (phone = '') => {
  const intl = toInternationalDigits(phone);
  if (intl) return `tel:+${intl}`;
  const digits = digitsOnly(phone);
  return digits.length >= 3 ? `tel:${digits}` : '';
};

// Pakistani landlines (92 + area code) have no WhatsApp or SMS; mobiles start with 923.
const canMessage = (intl) => Boolean(intl) && (!intl.startsWith('92') || intl.startsWith('923'));

/** WhatsApp chat link; opens the app on phones and WhatsApp Web on computers. */
export const getWhatsAppHref = (phone = '', message = '') => {
  const intl = toInternationalDigits(phone);
  if (!canMessage(intl)) return '';
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${intl}${text}`;
};

/** SMS link with an optional message already typed in. */
export const getSmsHref = (phone = '', message = '') => {
  const intl = toInternationalDigits(phone);
  if (!canMessage(intl)) return '';
  return `sms:+${intl}${message ? `?body=${encodeURIComponent(message)}` : ''}`;
};

export const getMailHref = (email = '', subject = '') => {
  const value = String(email).trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return '';
  return `mailto:${value}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
};
