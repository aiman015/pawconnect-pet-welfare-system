import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Expand,
  HeartHandshake,
  MapPin,
  ShieldPlus,
} from 'lucide-react';
import SafeImage from '../common/SafeImage';
import { Badge, Button, Card, ProgressBar } from '../ui';
import RescueTimeline from './RescueTimeline';
import RescuePhotoLightbox from './RescuePhotoLightbox';
import {
  getPinColor,
  PIN_COLOR_MAP,
  RESCUE_URGENCY_OPTIONS,
} from './rescueConstants';
import { IMAGES } from '../../constants/images';
import { formatCurrency, formatRelativeTime } from '../../utils/formatters';
import { resolveMediaUrl } from '../../utils/media';
import { formatRescueAddress } from './rescueMapShared';

const RescueCaseCard = ({
  rescue,
  canClaim = false,
  claiming = false,
  onClaim,
}) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const photos =
    rescue.photos?.length > 0 ? rescue.photos : [IMAGES.PLACEHOLDER];
  const pinColorKey = getPinColor(rescue);
  const pinMeta = PIN_COLOR_MAP[pinColorKey] || PIN_COLOR_MAP.orange;
  const urgencyMeta =
    RESCUE_URGENCY_OPTIONS.find((u) => u.value === rescue.urgency) ||
    RESCUE_URGENCY_OPTIONS[1];

  const hasDonationGoal = Number(rescue.donation?.target) > 0;
  const latestUpdate = rescue.updates?.[0];

  return (
    <>
      <Card hoverable padding="p-0" className="flex flex-col overflow-hidden">
        {/* Photo Header with Lightbox Trigger */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setLightboxIndex(0);
              setLightboxOpen(true);
            }}
            className="group relative block w-full text-left"
          >
            <SafeImage
              src={resolveMediaUrl(photos[0])}
              alt={`${rescue.animalType} rescue case`}
              className="h-52 w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-xl bg-ink-900/75 px-2.5 py-1 text-[11px] font-bold bg-ivory backdrop-blur-xs">
              <Expand className="h-3 w-3" />
              {photos.length} photo{photos.length === 1 ? '' : 's'}
            </span>
          </button>

          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <Badge variant={pinMeta.badgeVariant} size="sm" dot>
              {pinMeta.label}
            </Badge>
            <Badge variant={urgencyMeta.badgeVariant} size="sm">
              {urgencyMeta.label} Urgency
            </Badge>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Link
                  to={`/rescues/${rescue._id}`}
                  className="font-display text-xl font-bold capitalize text-ink-900 hover:text-brand-500"
                >
                  {rescue.animalType} · {rescue.condition.replace(/-/g, ' ')}
                </Link>
                <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-ink-700">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-500" />
                  <span className="truncate">
                    {formatRescueAddress(rescue.location)}
                  </span>
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-ink-700">
                <Clock className="h-3 w-3" />
                {formatRelativeTime(rescue.dateTime || rescue.createdAt)}
              </span>
            </div>

            <p className="line-clamp-2 text-xs leading-relaxed text-ink-700">
              {rescue.description}
            </p>

            {/* Compact 7-Stage Visual Stepper */}
            <RescueTimeline currentStatus={rescue.status} compact />

            {/* Latest Timeline Update */}
            {latestUpdate && (
              <div className="rounded-xl bg-surface-2/65 px-3 py-2 text-[11px] text-ink-900">
                <strong className="font-extrabold">Latest update:</strong>{' '}
                {latestUpdate.text}
              </div>
            )}

            {/* Donation Progress Bar + Quick Link */}
            {hasDonationGoal && (
              <div className="rounded-xl border border-accent-500/35 bg-accent-50/70 p-3">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-ink-900">
                  <span className="inline-flex items-center gap-1">
                    <HeartHandshake className="h-3.5 w-3.5 text-brand-500" />
                    Treatment Fund
                  </span>
                  <span>
                    {formatCurrency(rescue.donation.collected)} /{' '}
                    {formatCurrency(rescue.donation.target)}
                  </span>
                </div>
                <ProgressBar
                  value={rescue.donation.collected}
                  max={rescue.donation.target}
                  showPercentage={false}
                  variant="accent"
                  size="sm"
                />
                <div className="mt-1.5 flex justify-end">
                  <Link
                    to="/donate"
                    className="text-[11px] font-extrabold text-brand-500 hover:underline"
                  >
                    Donate to Rescue Fund →
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-ink-700/10 pt-3">
            <Link to={`/rescues/${rescue._id}`} className="flex-1">
              <Button
                variant="outline"
                size="sm"
                fullWidth
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                View Timeline
              </Button>
            </Link>

            {canClaim && !rescue.assignedRescuer && rescue.status !== 'resolved' && (
              <Button
                size="sm"
                loading={claiming}
                onClick={() => onClaim?.(rescue)}
                leftIcon={<ShieldPlus className="h-3.5 w-3.5" />}
              >
                Claim Case
              </Button>
            )}
          </div>
        </div>
      </Card>

      <RescuePhotoLightbox
        photos={photos}
        isOpen={lightboxOpen}
        initialIndex={lightboxIndex}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
};

export default RescueCaseCard;

