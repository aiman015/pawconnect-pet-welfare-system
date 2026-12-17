import { IMAGES } from '../../constants/images';
import { formatRelativeTime } from '../../utils/formatters';
import { resolveMediaUrl } from '../../utils/media';

// "reported 2h ago" for recent cases, "reported on Dec 7, 2026" for older ones.
export const reportedText = (date) => {
  const rel = formatRelativeTime(date);
  if (!rel) return '';
  return /ago$|^just now$/i.test(rel) ? `reported ${rel.toLowerCase()}` : `reported on ${rel}`;
};

export const PIN_SYMBOLS = {
  red: '!',
  orange: '🐾',
  blue: '?',
  green: '✓',
};

// Stock photo per animal when the reporter didn't upload one,
// with the spot to keep in view so the animal isn't cropped off.
const SPECIES_PHOTO = {
  dog: [IMAGES.STRAY, '22% 50%'],
  puppy: [IMAGES.STRAY, '22% 50%'],
  cat: [IMAGES.CAT_RAGDOLL, '50% 60%'],
  kitten: [IMAGES.CAT_RAGDOLL, '50% 60%'],
  rabbit: [IMAGES.RABBIT, '50% 50%'],
  bird: [IMAGES.BIRD, '50% 40%'],
  parrot: [IMAGES.BIRD, '50% 40%'],
  turtle: [IMAGES.TURTLE, '50% 50%'],
  tortoise: [IMAGES.TURTLE, '50% 50%'],
  hamster: [IMAGES.HAMSTER, '50% 50%'],
  fish: [IMAGES.FISH, '50% 50%'],
};

// { src, position } for a rescue case: the reporter's photo, else a stock one.
export const rescuePhoto = (rescue) => {
  const uploaded = resolveMediaUrl(rescue?.photos?.[0]);
  if (uploaded) return { src: uploaded, position: '50% 50%' };
  const [src, position] =
    SPECIES_PHOTO[String(rescue?.animalType || '').toLowerCase()] || [IMAGES.RESCUE, '50% 45%'];
  return { src, position };
};

// "Street, City" without repeating the city when the address already has it.
export const formatRescueAddress = (location = {}) => {
  const address = String(location?.address || '').trim();
  const city = String(location?.city || '').trim();
  if (!address) return city;
  if (!city || address.toLowerCase().includes(city.toLowerCase())) return address;
  return `${address}, ${city}`;
};

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const URGENCY_STYLE = {
  critical: 'background:#B23A2E;color:#FFFFFF;',
  high: 'background:#FDE8E6;color:#9A2F25;',
  medium: 'background:#FBF1DE;color:#7A5410;',
  low: 'background:#E7F1EC;color:#1F4D3A;',
};

// One pop-up design for both the Google map and the free backup map.
// "View Case" carries data-route so both maps open the case inside the app
// (no full page reload); the href is only a fallback.
export const buildRescuePopupHtml = (rescue = {}) => {
  const photo = rescuePhoto(rescue);
  const animalType = escapeHtml(rescue.animalType || 'Rescue case');
  const condition = escapeHtml(String(rescue.condition || 'Unknown').replace(/-/g, ' '));
  const address = escapeHtml(formatRescueAddress(rescue.location) || 'Location unavailable');
  const status = escapeHtml(String(rescue.status || 'Unknown').replace(/-/g, ' '));
  const urgency = String(rescue.urgency || '').toLowerCase();
  const urgencyTag = urgency
    ? `<span style="position:absolute;left:8px;top:8px;border-radius:999px;padding:2px 8px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;${
        URGENCY_STYLE[urgency] || URGENCY_STYLE.low
      }">${escapeHtml(urgency)}</span>`
    : '';
  const reported = rescue.createdAt
    ? ` · ${escapeHtml(reportedText(rescue.createdAt))}`
    : '';
  const route = `/rescue/${encodeURIComponent(String(rescue._id || ''))}`;

  return `
    <div style="width:220px;font-family:'Plus Jakarta Sans',Arial,sans-serif;">
      <div style="position:relative;height:110px;border-radius:10px;overflow:hidden;background:#EFEAE0;margin-bottom:8px;">
        <img src="${escapeHtml(photo.src)}" alt="" loading="lazy"
             style="width:100%;height:100%;object-fit:cover;object-position:${photo.position};display:block;"
             onerror="this.style.display='none'" />
        ${urgencyTag}
      </div>
      <p style="font-size:13px;font-weight:800;color:#22302A;margin:0 0 2px;text-transform:capitalize;">
        ${animalType} · ${condition}
      </p>
      <p style="font-size:11px;color:#667A6F;margin:0 0 4px;">${address}${reported}</p>
      <p style="font-size:11px;font-weight:700;color:#1F4D3A;margin:0 0 8px;text-transform:capitalize;">
        Status: ${status}
      </p>
      <a href="${route}" data-route="${route}"
         style="display:inline-block;background:#1F4D3A;color:#FFFFFF;text-decoration:none;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;">
        View Case
      </a>
    </div>
  `;
};
