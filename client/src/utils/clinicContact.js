/**
 * Where the Contact / On-Call button of a clinic should take the user.
 *  1. the clinic's own website
 *  2. a verified public listing or booking page for that clinic
 *  3. a Google Maps search for that exact clinic name and address, which
 *     shows the clinic's phone number, opening hours and reviews
 * Every link opens in a new tab.
 */
export const getClinicContactLink = (clinic) => {
  if (!clinic) return null;

  const safeUrl = (value) => {
    try {
      const url = new URL(String(value || '').trim());
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    } catch {
      return '';
    }
  };

  const website = safeUrl(clinic.website);
  if (website) {
    return {
      href: website,
      kind: 'website',
      label: 'Visit Website',
      shortLabel: 'Website',
      description: 'Opens the clinic’s official website',
    };
  }

  const contactUrl = safeUrl(clinic.contactUrl);
  if (contactUrl) {
    return {
      href: contactUrl,
      kind: 'listing',
      label: 'Contact & Booking Page',
      shortLabel: 'Contact Page',
      description: 'Opens the clinic’s public contact and booking page',
    };
  }

  return {
    href: getClinicMapsSearchUrl(clinic),
    kind: 'maps',
    label: 'Contact Info on Google Maps',
    shortLabel: 'Contact Info',
    description: 'Opens this clinic on Google Maps with its phone number and hours',
  };
};

/** Google Maps search for this clinic (name + address), not a generic page. */
export const getClinicMapsSearchUrl = (clinic) => {
  const query = [clinic?.name, clinic?.address || clinic?.area, clinic?.city]
    .filter(Boolean)
    .join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

/** Turn-by-turn directions to the clinic's address. */
export const getClinicDirectionsUrl = (clinic) => {
  const destination = [clinic?.name, clinic?.address, clinic?.city]
    .filter(Boolean)
    .join(', ');
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
};

/** tel: link with spaces and dashes removed; empty when there is no number. */
export const getClinicTelHref = (clinic) => {
  const digits = String(clinic?.phone || '').replace(/[^\d+]/g, '');
  return digits.length >= 3 ? `tel:${digits}` : '';
};

export const hasListedHours = (clinic) =>
  Array.isArray(clinic?.timings) && clinic.timings.length > 0;

/** Two-letter initials for the clinic badge shown when there is no photo. */
export const getClinicInitials = (name = '') => {
  const words = String(name)
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w && !['the', 'and', 'of', 'dr'].includes(w.toLowerCase()));
  if (words.length === 0) return 'PC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};
