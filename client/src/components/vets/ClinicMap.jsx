import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import ClusterLayer from '../common/ClusterLayer';
import { COLORS } from '../../constants/theme';

const createPinIcon = (color, label = '🐾') =>
  L.divIcon({
    className: 'pawconnect-leaflet-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;background:${color};color:#FBF8F2;border:3px solid #FFFFFF;box-shadow:0 6px 14px rgba(31,77,58,0.28);font-size:15px;">${label}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -34],
  });

const CLINIC_ICON = createPinIcon(COLORS.brand, '🐾');
const EMERGENCY_ICON = createPinIcon(COLORS.danger, '✚');
const USER_ICON = createPinIcon(COLORS.info, '📍');

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const MapRecenter = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (Array.isArray(center) && center.length === 2) {
      map.setView(center, zoom || map.getZoom(), { animate: true });
    }
  }, [center, zoom, map]);
  return null;
};

const ClinicMap = ({
  clinics = [],
  userLocation = null,
  center = [33.6844, 73.0479],
  zoom = 11,
  heightClass = 'h-[460px] lg:h-[640px]',
}) => {
  const clusterItems = useMemo(() => {
    return clinics
      .map((clinic) => {
        const coords = clinic.location?.coordinates;
        if (!Array.isArray(coords) || coords.length !== 2) return null;
        const [lng, lat] = coords;
        const rating = Number(clinic.rating || 0).toFixed(1);
        const popupHtml = `
          <div style="min-width:200px;font-family:Nunito,sans-serif;">
            <p style="font-size:12px;font-weight:800;color:#22302A;margin:0 0 3px;">${escapeHtml(clinic.name)}</p>
            <p style="font-size:11px;color:#667A6F;margin:0 0 6px;">${escapeHtml(clinic.area ? `${clinic.area}, ` : '')}${escapeHtml(clinic.city)}</p>
            <div style="display:flex;gap:8px;font-size:11px;font-weight:700;margin-bottom:8px;">
              ${clinic.isEmergency ? '<span style="color:#D64545;">24/7 ER</span>' : ''}
              <span style="color:#22302A;">★ ${rating}</span>
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <button
                type="button"
                data-route="/vets/${escapeHtml(clinic._id)}"
                style="background:#1F4D3A;color:#FFFFFF;border:0;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;"
              >
                View Clinic
              </button>
              <a
                href="tel:${escapeHtml(clinic.phone || '')}"
                style="background:#E6EFE6;color:#22302A;border-radius:8px;padding:5px 8px;font-size:11px;font-weight:700;text-decoration:none;"
              >
                Call
              </a>
            </div>
          </div>
        `;
        return {
          id: clinic._id,
          position: [lat, lng],
          icon: clinic.isEmergency ? EMERGENCY_ICON : CLINIC_ICON,
          popupHtml,
        };
      })
      .filter(Boolean);
  }, [clinics]);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-soft ${heightClass}`}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapRecenter center={center} zoom={zoom} />

        {userLocation && (
          <Marker
            position={[userLocation.lat, userLocation.lng]}
            icon={USER_ICON}
          >
            <Popup>
              <div className="font-sans text-xs font-bold text-ink-900">
                Your Current Location
              </div>
            </Popup>
          </Marker>
        )}

        <ClusterLayer items={clusterItems} />
      </MapContainer>
    </div>
  );
};

export default ClinicMap;
