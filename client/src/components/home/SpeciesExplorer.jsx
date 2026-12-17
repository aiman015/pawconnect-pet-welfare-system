import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { SPECIES_SHOWCASE } from '../../constants/modules';
import { cn } from '../../utils/cn';

const SPECIES_STYLE = {
  dog: { emoji: '🐕', bg: 'from-[#2C7A63] to-[#0E2F27]', note: 'Vaccines, walks and training basics', topics: ['Vaccination plan', 'Daily exercise', 'Grooming'] },
  cat: { emoji: '🐈', bg: 'from-[#B9733F] to-[#4A2A18]', note: 'Litter, play and indoor safety', topics: ['Litter hygiene', 'Indoor enrichment', 'Deworming'] },
  rabbit: { emoji: '🐇', bg: 'from-[#8D6AA8] to-[#2F2140]', note: 'Hay-first diet and safe housing', topics: ['Hay and greens', 'Hutch space', 'Dental care'] },
  bird: { emoji: '🦜', bg: 'from-[#2F86B8] to-[#0F3350]', note: 'Cage setup, diet and social time', topics: ['Seed and fresh food', 'Cage cleaning', 'Wing safety'] },
  hamster: { emoji: '🐹', bg: 'from-[#C7923C] to-[#5A3D10]', note: 'Wheel, bedding and gentle handling', topics: ['Bedding changes', 'Night activity', 'Chew toys'] },
  fish: { emoji: '🐠', bg: 'from-[#2AA6A6] to-[#0B3B45]', note: 'Water quality and tank cycling', topics: ['Tank cycling', 'Water tests', 'Feeding amounts'] },
  turtle: { emoji: '🐢', bg: 'from-[#5E8F3E] to-[#1D3312]', note: 'Basking, UVB and clean water', topics: ['UVB and heat', 'Basking spot', 'Shell health'] },
};

const SpeciesExplorer = () => {
  const [active, setActive] = useState('dog');

  return (
    <div className="flex h-[440px] flex-col gap-2 sm:h-[400px] lg:flex-row">
      {SPECIES_SHOWCASE.map((sp) => {
        const style = SPECIES_STYLE[sp.id] || SPECIES_STYLE.dog;
        const isActive = active === sp.id;
        return (
          <Link
            key={sp.id}
            to="/care-guide"
            onMouseEnter={() => setActive(sp.id)}
            onFocus={() => setActive(sp.id)}
            aria-label={`${sp.name} care guide`}
            className={cn(
              'group relative isolate min-h-[44px] overflow-hidden rounded-3xl bg-gradient-to-br text-white outline-none transition-[flex-grow] duration-500 ease-out',
              style.bg,
              isActive ? 'flex-[5]' : 'flex-1'
            )}
          >
            <span
              className={cn(
                'absolute right-5 top-1/2 -translate-y-1/2 transition-all duration-500 lg:left-1/2 lg:right-auto lg:-translate-x-1/2',
                isActive ? 'text-6xl opacity-95 lg:text-[110px]' : 'text-3xl opacity-90 lg:text-4xl'
              )}
              aria-hidden="true"
            >
              {style.emoji}
            </span>
            {/* Photo covers the emoji art; if it fails to load the emoji shows instead */}
            <img
              src={sp.image}
              alt=""
              loading="lazy"
              draggable="false"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/10" />

            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
              <p className="font-display text-lg font-semibold leading-tight sm:text-xl">{sp.name}</p>
              <div
                className={cn(
                  'overflow-hidden transition-all duration-500',
                  isActive ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'
                )}
              >
                <p className="mt-1 text-sm text-white/85">{style.note}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {style.topics.map((t) => (
                    <span key={t} className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm">
                      {t}
                    </span>
                  ))}
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-accent-300">
                  Open the {sp.name.toLowerCase()} guide
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
};

export default SpeciesExplorer;
