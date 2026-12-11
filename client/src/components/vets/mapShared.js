import {
  getClinicContactLink,
  getClinicDirectionsUrl,
  getClinicTelHref,
} from '../../utils/clinicContact';

// Shared by the Google map and the free (Leaflet) map.

// Google Maps is used when a key is set in client/.env (VITE_GOOGLE_MAPS_API_KEY).
export const GOOGLE_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
// A Map ID is needed for Google's current marker type; DEMO_MAP_ID is Google's test ID.
export const GOOGLE_MAP_ID = (import.meta.env.VITE_GOOGLE_MAP_ID || '').trim() || 'DEMO_MAP_ID';

export const PAKISTAN_CENTER = [30.3753, 69.3451];
export const PAKISTAN_ZOOM = 5;

export // Every word the map itself shows, in both languages.
const MAP_TEXT = {
  en: {
    dir: 'ltr',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    emergency: '24/7 ER',
    rating: 'Rating',
    noReviews: 'No reviews yet',
    view: 'View Clinic',
    call: 'Call',
    directions: 'Directions',
    website: 'Website',
    contact: 'Contact',
    you: 'Your Current Location',
    label: 'Map language',
    approx: 'Pins are placed at the listed street or block.',
    legendClinic: 'Clinic',
    legendEmergency: '24/7 Emergency',
  },
  ur: {
    dir: 'rtl',
    zoomIn: 'قریب کریں',
    zoomOut: 'دور کریں',
    emergency: '24/7 ایمرجنسی',
    rating: 'ریٹنگ',
    noReviews: 'ابھی کوئی ریویو نہیں',
    view: 'کلینک دیکھیں',
    call: 'کال کریں',
    directions: 'راستہ',
    website: 'ویب سائٹ',
    contact: 'رابطہ',
    you: 'آپ کا موجودہ مقام',
    label: 'نقشے کی زبان',
    approx: 'نشان درج شدہ گلی یا بلاک پر لگائے گئے ہیں۔',
    legendClinic: 'کلینک',
    legendEmergency: '24/7 ایمرجنسی',
  },
};

export const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const toLatLng = (clinic) => {
  const coords = clinic?.location?.coordinates;
  if (!Array.isArray(coords) || coords.length !== 2) return null;
  const [lng, lat] = coords.map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return [lat, lng];
};

export const buildClinicPopupHtml = (clinic, t) => {
  const reviews = Number(clinic.numReviews || 0);
  const ratingText =
    reviews > 0
      ? `★ ${Number(clinic.rating || 0).toFixed(1)}`
      : t.noReviews;
  const contact = getClinicContactLink(clinic);
  const tel = getClinicTelHref(clinic);
  const linkStyle =
    'background:#E6EFE6;color:#22302A;border-radius:8px;padding:5px 8px;font-size:11px;font-weight:700;text-decoration:none;';

  const popupHtml = `
    <div dir="${t.dir}" style="min-width:210px;max-width:240px;font-family:Nunito,'Noto Nastaliq Urdu',sans-serif;text-align:${t.dir === 'rtl' ? 'right' : 'left'};">
      <p dir="auto" style="font-size:12px;font-weight:800;color:#22302A;margin:0 0 3px;">${escapeHtml(clinic.name)}</p>
      <p dir="auto" style="font-size:11px;color:#667A6F;margin:0 0 6px;">${escapeHtml(clinic.area ? `${clinic.area}, ` : '')}${escapeHtml(clinic.city)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;font-size:11px;font-weight:700;margin-bottom:8px;">
        ${clinic.isEmergency ? `<span style="color:#D64545;">${t.emergency}</span>` : ''}
        <span style="color:#22302A;">${escapeHtml(ratingText)}</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
        <button type="button" data-route="/vets/${escapeHtml(clinic._id)}"
          style="background:#1F4D3A;color:#FFFFFF;border:0;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;">
          ${t.view}
        </button>
        ${tel ? `<a href="${escapeHtml(tel)}" style="${linkStyle}">${t.call}</a>` : ''}
        <a href="${escapeHtml(contact.href)}" target="_blank" rel="noopener noreferrer" style="${linkStyle}">
          ${contact.kind === 'website' ? t.website : t.contact}
        </a>
        <a href="${escapeHtml(getClinicDirectionsUrl(clinic))}" target="_blank" rel="noopener noreferrer" style="${linkStyle}">
          ${t.directions}
        </a>
      </div>
    </div>
  `;
  return popupHtml;
};
