import { Link } from 'react-router-dom';
import { ExternalLink, MapPin, Phone } from 'lucide-react';
import SafeImage from '../common/SafeImage';
import { Badge, Button, Card, StarRating } from '../ui';
import { IMAGES } from '../../constants/images';

/**
 * NFR-MNT-01: one reusable clinic card, used on the Vet Finder page and the
 * Emergency page, so clinics look the same everywhere (EIR-UI-02).
 *
 * variant="finder"    full card: photo, status badges, rating, services, Book button
 * variant="emergency" compact card: 24/7 badge, address, Call Now and Directions
 */
const ClinicCard = ({ clinic, variant = 'finder', onBook }) => {
  if (!clinic) return null;

  if (variant === 'emergency') {
    const coords = clinic.location?.coordinates || [73.0551, 33.7215];
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`;

    return (
      <Card padding="p-5" className="border-danger/20">
        <div className="flex items-start justify-between gap-2">
          <Badge variant="danger" size="sm" dot>
            24/7 Emergency
          </Badge>
          {clinic.distanceKm !== undefined && (
            <Badge variant="sky" size="sm">
              {clinic.distanceKm} km
            </Badge>
          )}
        </div>
        <h3 className="mt-3 font-display text-lg font-bold text-ink-900">
          {clinic.name}
        </h3>
        <p className="mt-1 flex items-start gap-1.5 text-xs text-ink-700">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
          <span>{clinic.address}</span>
        </p>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-ink-700/10 pt-3">
          <a href={`tel:${clinic.phone}`} className="flex-1">
            <Button
              variant="danger"
              size="sm"
              fullWidth
              leftIcon={<Phone className="h-3.5 w-3.5" />}
            >
              Call Now
            </Button>
          </a>
          <a href={mapsUrl} target="_blank" rel="noreferrer">
            <Button
              variant="outline"
              size="sm"
              rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
            >
              Directions
            </Button>
          </a>
        </div>
      </Card>
    );
  }

  const doctorCount = clinic.doctors?.length || 1;

  return (
    <Card hoverable padding="p-4" className="overflow-hidden">
      <div className="flex flex-col gap-4 sm:flex-row">
        <Link to={`/vets/${clinic._id}`} className="shrink-0 sm:w-32">
          <SafeImage
            src={clinic.images?.[0] || IMAGES.VET_CLINIC}
            alt={clinic.name}
            className="h-32 w-full rounded-xl object-cover"
          />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              {clinic.isEmergency && (
                <Badge variant="danger" size="sm" dot>
                  24/7 ER
                </Badge>
              )}
              <Badge variant={clinic.isOpenNow ? 'done' : 'default'} size="sm">
                {clinic.isOpenNow ? 'Open Now' : 'Closed'}
              </Badge>
              {clinic.homeVisit && (
                <Badge variant="sky" size="sm">
                  Home Visit
                </Badge>
              )}
            </div>

            <Link
              to={`/vets/${clinic._id}`}
              className="mt-1.5 block font-display text-lg font-bold text-ink-900 hover:text-brand-500"
            >
              {clinic.name}
            </Link>
            <p className="text-xs font-semibold text-ink-700">
              {clinic.area ? `${clinic.area}, ` : ''}
              {clinic.city}
              {clinic.distanceKm !== undefined && ` · ${clinic.distanceKm} km away`}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <StarRating value={clinic.rating || 0} readOnly size="sm" showValue />
              <span className="text-[11px] font-bold text-ink-700">
                {doctorCount} doctor{doctorCount === 1 ? '' : 's'}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1">
              {(clinic.services || []).slice(0, 4).map((s) => (
                <span
                  key={s}
                  className="rounded-lg bg-surface-2 px-2 py-0.5 text-[10px] font-bold capitalize text-ink-900"
                >
                  {s.replace('-', ' ')}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink-700/10 pt-3">
            <Link to={`/vets/${clinic._id}`} className="flex-1">
              <Button variant="outline" size="sm" fullWidth>
                View Details
              </Button>
            </Link>
            {onBook && (
              <Button size="sm" onClick={() => onBook(clinic)}>
                Book
              </Button>
            )}
            <a
              href={`tel:${clinic.phone}`}
              className="inline-flex h-9 items-center justify-center rounded-xl border border-ink-700/20 bg-surface-2/70 px-2.5 text-ink-900 hover:bg-surface-2"
              aria-label={`Call ${clinic.name}`}
            >
              <Phone className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default ClinicCard;
