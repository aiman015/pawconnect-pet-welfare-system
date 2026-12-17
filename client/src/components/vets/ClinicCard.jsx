import { Link } from 'react-router-dom';
import {
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  Navigation,
  Phone,
} from 'lucide-react';
import ClinicPhoto from './ClinicPhoto';
import { Badge, Button, Card, StarRating } from '../ui';
import {
  getClinicContactLink,
  getClinicDirectionsUrl,
  getClinicInitials,
  getClinicTelHref,
  hasListedHours,
} from '../../utils/clinicContact';
import { cn } from '../../utils/cn';

/**
 * NFR-MNT-01: one reusable clinic card, used on the Vet Finder page and the
 * Emergency page, so clinics look the same everywhere (EIR-UI-02).
 *
 * variant="finder"    full card: photo or initials, status, rating, services,
 *                     Book, Call and On-Call / Contact buttons
 * variant="emergency" compact card: 24/7 badge, address, Call, Contact and
 *                     Directions
 *
 * The Contact / On-Call button opens the clinic's own website, or its public
 * contact/booking page, or this clinic on Google Maps (phone + hours), always
 * in a new tab.
 */

// Shown instead of a photo, so no two clinics share the same stock picture.
const ClinicBadge = ({ clinic, className }) => (
  <div
    aria-hidden="true"
    className={cn(
      'flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-[#0E2F27] via-[#14463A] to-[#1F6F5C] text-white',
      className
    )}
  >
    <span className="font-display text-3xl font-bold leading-none tracking-wide">
      {getClinicInitials(clinic.name)}
    </span>
    <span className="mt-2 max-w-[90%] truncate rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
      {clinic.city}
    </span>
  </div>
);

const ContactButton = ({ clinic, size = 'sm', fullWidth = false, compactLabel = false }) => {
  const contact = getClinicContactLink(clinic);
  if (!contact) return null;
  const Icon = contact.kind === 'website' ? Globe : ExternalLink;
  return (
    <a
      href={contact.href}
      target="_blank"
      rel="noopener noreferrer"
      title={contact.description}
      className={cn(fullWidth && 'flex-1')}
    >
      <Button
        variant="outline"
        size={size}
        fullWidth={fullWidth}
        leftIcon={<Icon className="h-3.5 w-3.5" />}
      >
        {compactLabel ? contact.shortLabel : contact.label}
      </Button>
    </a>
  );
};

const ClinicCard = ({ clinic, variant = 'finder', onBook, priority = false, isMine = false }) => {
  if (!clinic) return null;

  const tel = getClinicTelHref(clinic);
  const listedHours = hasListedHours(clinic);

  if (variant === 'emergency') {
    return (
      <Card padding="p-0" className="group flex h-full overflow-hidden border-danger/20 transition-shadow hover:shadow-soft-lg">
        <Link to={`/vets/${clinic._id}`} className="relative hidden w-28 shrink-0 overflow-hidden sm:block">
          <div className="absolute inset-0">
            <ClinicPhoto
              clinic={clinic}
              width={240}
              height={240}
              className="h-full w-full transition-transform duration-500 group-hover:scale-110"
              fallback={<ClinicBadge clinic={clinic} className="h-full w-full" />}
            />
          </div>
        </Link>
        <div className="flex min-w-0 flex-1 flex-col p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="danger" size="sm" dot>
              24/7 Emergency
            </Badge>
            {clinic.distanceKm !== undefined && (
              <Badge variant="sky" size="sm">
                {clinic.distanceKm} km away
              </Badge>
            )}
          </div>
          <Link to={`/vets/${clinic._id}`} className="mt-1.5 block truncate font-display text-lg font-bold text-ink-900 hover:text-brand-600">
            {clinic.name}
          </Link>
          <p className="mt-0.5 flex items-start gap-1.5 text-xs text-ink-700">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
            <span className="line-clamp-2">{clinic.address}</span>
          </p>
          {clinic.phone && (
            <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-ink-900">
              <Phone className="h-3.5 w-3.5 shrink-0 text-danger" />
              {clinic.phone}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {tel && (
              <a href={tel}>
                <Button variant="danger" size="sm" leftIcon={<Phone className="h-3.5 w-3.5" />}>
                  Call Now
                </Button>
              </a>
            )}
            <ContactButton clinic={clinic} compactLabel />
            <a href={getClinicDirectionsUrl(clinic)} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" leftIcon={<Navigation className="h-3.5 w-3.5" />}>
                Directions
              </Button>
            </a>
          </div>
        </div>
      </Card>
    );
  }

  const doctorCount = clinic.doctors?.length || 0;
  const reviews = Number(clinic.numReviews || 0);

  return (
    <Card hoverable padding="p-4" className="overflow-hidden">
      <div className="flex flex-col gap-4 sm:flex-row">
        <Link to={`/vets/${clinic._id}`} className="shrink-0 sm:w-32">
          <ClinicPhoto
            clinic={clinic}
            loading={priority ? 'eager' : 'lazy'}
            width={360}
            height={270}
            className="h-40 w-full rounded-xl sm:h-32"
            fallback={<ClinicBadge clinic={clinic} className="h-40 w-full sm:h-32" />}
          />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              {isMine && (
                <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                  Your clinic
                </span>
              )}
              {clinic.isEmergency && (
                <Badge variant="danger" size="sm" dot>
                  24/7 ER
                </Badge>
              )}
              {listedHours ? (
                <Badge variant={clinic.isOpenNow ? 'done' : 'default'} size="sm">
                  {clinic.isOpenNow ? 'Open Now' : 'Closed'}
                </Badge>
              ) : (
                <Badge variant="default" size="sm">
                  <Clock className="h-3 w-3" /> Call for hours
                </Badge>
              )}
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
              {reviews > 0 ? (
                <StarRating value={clinic.rating || 0} readOnly size="sm" showValue />
              ) : (
                <span className="text-[11px] font-bold text-ink-700">No reviews yet</span>
              )}
              {doctorCount > 0 && (
                <span className="text-[11px] font-bold text-ink-700">
                  {doctorCount} doctor{doctorCount === 1 ? '' : 's'} listed
                </span>
              )}
            </div>

            {(clinic.services || []).length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1">
                {clinic.services.slice(0, 4).map((s) => (
                  <span
                    key={s}
                    className="rounded-lg bg-surface-2 px-2 py-0.5 text-[10px] font-bold capitalize text-ink-900"
                  >
                    {s.replace(/-/g, ' ')}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink-700/10 pt-3">
            <Link to={`/vets/${clinic._id}`} className="min-w-[7rem] flex-1">
              <Button variant="outline" size="sm" fullWidth>
                View Details
              </Button>
            </Link>
            {isMine ? (
              <Link to={`/vet-console?tab=clinic&clinic=${clinic._id}`}>
                <Button size="sm">Edit</Button>
              </Link>
            ) : (
              onBook && (
                <Button size="sm" onClick={() => onBook(clinic)}>
                  Book
                </Button>
              )
            )}
            <ContactButton clinic={clinic} compactLabel />
            {tel && (
              <a
                href={tel}
                className="inline-flex h-9 items-center justify-center rounded-xl border border-ink-700/20 bg-surface-2/70 px-2.5 text-ink-900 hover:bg-surface-2"
                aria-label={`Call ${clinic.name} on ${clinic.phone}`}
                title={`Call ${clinic.phone}`}
              >
                <Phone className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

export default ClinicCard;
