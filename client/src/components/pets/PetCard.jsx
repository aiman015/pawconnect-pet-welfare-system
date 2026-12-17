import { Link } from 'react-router-dom';
import { CalendarClock, Edit3, Eye, Trash2 } from 'lucide-react';
import SafeImage from '../common/SafeImage';
import { Badge, Button, Card } from '../ui';
import WellnessRing from './WellnessRing';
import { IMAGES } from '../../constants/images';
import { resolveMediaUrl } from '../../utils/media';

const SPECIES_FALLBACK_IMAGE = {
  dog: IMAGES.HERO_DOG,
  cat: IMAGES.HERO_CAT,
  rabbit: IMAGES.RABBIT,
  bird: IMAGES.BIRD,
  hamster: IMAGES.HAMSTER,
  fish: IMAGES.FISH,
  turtle: IMAGES.TURTLE,
  other: IMAGES.PLACEHOLDER,
};

const VACCINATION_CHIP = {
  up_to_date: { label: 'Vaccinated', variant: 'done' },
  due_soon: { label: 'Due Soon', variant: 'upcoming' },
  overdue: { label: 'Overdue', variant: 'overdue' },
  not_applicable: { label: 'No Shots Needed', variant: 'sky' },
  unknown: { label: 'Status Unset', variant: 'default' },
};

const PetCard = ({ pet, onEdit, onDelete }) => {
  // No saved photo: show the plain placeholder (same as the details page),
  // not a stock picture that looks like a real photo of this pet.
  const photoUrl = resolveMediaUrl(pet.photo) || IMAGES.PLACEHOLDER;

  const vaccineChip =
    VACCINATION_CHIP[pet.vaccinationStatus] || VACCINATION_CHIP.unknown;
  const upcomingCount = pet.careStats?.upcomingTasks || 0;

  return (
    <Card hoverable padding="p-0" className="flex flex-col overflow-hidden">
      <div className="relative">
        <Link to={`/pets/${pet._id || pet.id}`}>
          <SafeImage
            src={photoUrl}
            alt={pet.name}
            fallbackSrc={SPECIES_FALLBACK_IMAGE[pet.species] || IMAGES.PLACEHOLDER}
            className="h-52 w-full object-cover transition-transform duration-300 hover:scale-105"
          />
        </Link>
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant="brand" size="sm" className="capitalize">
            {pet.species}
          </Badge>
          <Badge variant={vaccineChip.variant} size="sm" dot>
            {vaccineChip.label}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={`/pets/${pet._id || pet.id}`}
              className="font-display text-2xl font-bold text-ink-900 transition hover:text-brand-500"
            >
              {pet.name}
            </Link>
            <p className="mt-0.5 truncate text-xs font-bold text-ink-700">
              {pet.breed || 'Companion'} · {pet.age || 'Age unset'}
            </p>
            {pet.sharedFrom && (
              <p className="mt-1 truncate text-[11px] font-bold text-brand-500">
                From your Pet Owner account: {pet.sharedFrom.name}
              </p>
            )}
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-surface-2/80 px-2.5 py-1 text-xs font-bold text-ink-900">
              <CalendarClock className="h-3.5 w-3.5 text-brand-500" />
              <span>
                {upcomingCount} upcoming task{upcomingCount === 1 ? '' : 's'}
              </span>
            </div>
          </div>

          <WellnessRing
            score={pet.wellnessScore}
            label={pet.wellnessLabel}
            size={68}
            strokeWidth={6}
          />
        </div>

        <div className="mt-5 flex items-center gap-2 border-t border-ink-700/10 pt-4">
          <Link to={`/pets/${pet._id || pet.id}`} className="flex-1">
            <Button
              variant="outline"
              size="sm"
              fullWidth
              leftIcon={<Eye className="h-3.5 w-3.5" />}
            >
              Details
            </Button>
          </Link>
          {onEdit && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(pet)}
              aria-label={`Edit ${pet.name}`}
              leftIcon={<Edit3 className="h-3.5 w-3.5" />}
            >
              Edit
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(pet)}
              aria-label={`Delete ${pet.name}`}
              className="text-danger hover:bg-danger-50 hover:text-danger"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};

export default PetCard;

