export const PIN_SYMBOLS = {
  red: '!',
  orange: '🐾',
  blue: '?',
  green: '✓',
};

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const buildRescuePopupHtml = (rescue = {}) => {
  const animalType = escapeHtml(rescue.animalType || 'Rescue case');
  const condition = escapeHtml(
    String(rescue.condition || 'Unknown').replace(/-/g, ' ')
  );
  const address = escapeHtml(
    rescue.location?.address || rescue.location?.city || 'Location unavailable'
  );
  const status = escapeHtml(
    String(rescue.status || 'Unknown').replace(/-/g, ' ')
  );
  const rescueId = encodeURIComponent(String(rescue._id || ''));

  return `
    <div style="min-width:190px;font-family:Arial,sans-serif;">
      <p style="font-size:13px;font-weight:700;color:#22302A;margin:0 0 5px;">
        ${animalType}
      </p>
      <p style="font-size:12px;color:#667A6F;margin:0 0 5px;text-transform:capitalize;">
        ${condition}
      </p>
      <p style="font-size:11px;color:#667A6F;margin:0 0 5px;">
        ${address}
      </p>
      <p style="font-size:11px;font-weight:700;color:#1F4D3A;margin:0 0 10px;text-transform:capitalize;">
        Status: ${status}
      </p>
      <a href="/rescue/${rescueId}"
         style="display:inline-block;background:#1F4D3A;color:#FFFFFF;text-decoration:none;border-radius:8px;padding:7px 12px;font-size:12px;font-weight:700;">
        View Case
      </a>
    </div>
  `;
};
