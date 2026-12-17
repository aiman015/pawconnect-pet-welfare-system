export const formatCurrency = (amount, currency = 'PKR') => {
  const numeric = Number(amount) || 0;
  if (currency === 'PKR') {
    return `Rs. ${numeric.toLocaleString('en-PK')}`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(numeric);
};

export const formatDate = (dateInput, options = {}) => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  });
};

export const formatRelativeTime = (dateInput) => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)}d ago`;
  return formatDate(dateInput);
};

export const truncateText = (text = '', maxLength = 100) => {
  if (!text || text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trim()}…`;
};


// People's names: "Dr. Sana Malik (Pets & Paws Vet)" -> words without the
// part in brackets, so greetings and initials don't use "Dr." or "Vet)".
const HONORIFICS = /^(dr|mr|mrs|ms|miss|prof|sir|madam)\.?$/i;
const nameWords = (name = '') =>
  String(name)
    .replace(/\([^)]*\)/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

/** Short name for greetings: "Sana", or "Dr. Sana" when the name starts with a title. */
export const displayFirstName = (name = '', fallback = 'Friend') => {
  const words = nameWords(name);
  if (words.length === 0) return fallback;
  if (HONORIFICS.test(words[0]) && words[1]) {
    const title = words[0].replace(/\.?$/, '.');
    return `${title.charAt(0).toUpperCase()}${title.slice(1).toLowerCase()} ${words[1]}`;
  }
  return words[0];
};

/** Two-letter initials that skip titles like "Dr." and anything in brackets. */
export const personInitials = (name = '', fallback = 'PC') => {
  const words = nameWords(name).filter((w, i, all) => !(i === 0 && HONORIFICS.test(w) && all.length > 1));
  if (words.length === 0) return fallback;
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
};

/** True when an "active" campaign's deadline day is already over (it can no longer take donations). */
export const isCampaignPastDeadline = (campaign) => {
  if (!campaign?.deadline) return false;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return new Date(campaign.deadline) < todayStart;
};
