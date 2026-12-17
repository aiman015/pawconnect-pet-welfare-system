// Mirrors the server-side rules in server/src/routes/adoptionRoutes.js.
// The server is always the final authority; this only gives instant feedback.
export const LIVING_SITUATIONS = [
  { value: 'house', label: 'House with garden / yard' },
  { value: 'apartment', label: 'Apartment / flat' },
  { value: 'farm', label: 'Farm / rural property' },
  { value: 'other', label: 'Other' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9][0-9\s\-().]{5,22}[0-9]$/;

export const validateApplication = (v) => {
  const errors = {};
  const fullName = (v.fullName || '').trim();
  const email = (v.email || '').trim();
  const phone = (v.phone || '').trim();
  const city = (v.city || '').trim();
  const message = (v.message || '').trim();
  const digits = phone.replace(/\D/g, '');

  if (!fullName) errors.fullName = 'Full name is required.';
  else if (fullName.length < 2 || fullName.length > 80)
    errors.fullName = 'Full name must be between 2 and 80 characters.';

  if (!email) errors.email = 'Email address is required.';
  else if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';

  if (!phone) errors.phone = 'Phone number is required.';
  else if (!PHONE_RE.test(phone) || digits.length < 7 || digits.length > 15)
    errors.phone = 'Enter a valid phone number (7 to 15 digits, e.g. +92 300 1234567).';

  if (!city) errors.city = 'City is required.';
  else if (city.length < 2 || city.length > 60)
    errors.city = 'City must be between 2 and 60 characters.';

  if (!v.livingSituation) errors.livingSituation = 'Tell us about your living situation.';

  if (!message) errors.message = 'Please tell the owner why you would like this pet.';
  else if (message.length < 20)
    errors.message = `Please write at least 20 characters (${message.length}/20).`;
  else if (message.length > 1000) errors.message = 'Your message cannot exceed 1000 characters.';

  if ((v.experience || '').length > 500)
    errors.experience = 'Experience cannot exceed 500 characters.';

  if (!v.agreedToHomeCheck)
    errors.agreedToHomeCheck = 'You must agree to a possible home check and follow-up.';

  return errors;
};
