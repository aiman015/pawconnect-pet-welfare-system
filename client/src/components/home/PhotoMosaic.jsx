import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { IMAGES } from '../../constants/images';
import { cn } from '../../utils/cn';

const TILES = [
  { tag: 'Lost & Found', title: 'Post a lost pet and see smart matches', to: '/lost-found', img: IMAGES.LOST_DOG, pos: '50% 45%', span: 'row-span-2' },
  { tag: 'Vet finder', title: 'Open clinics near you, with free slots', to: '/vets', img: IMAGES.HOSPITAL, pos: '50% 38%', span: 'md:col-span-2' },
  { tag: 'Rescue', title: 'Report a stray in one minute', to: '/rescue/report', img: IMAGES.STRAY_DRAIN, pos: '40% 50%', span: 'row-span-2' },
  { tag: 'Volunteer', title: 'Foster, transport or feed', to: '/volunteer', img: IMAGES.SHELTER_VOLUNTEER, pos: '55% 55%', span: '' },
  { tag: 'Adopt', title: 'Meet pets that need a home', to: '/adoption', img: IMAGES.FAMILY_PARK, pos: '50% 40%', span: '' },
  { tag: 'Donate', title: 'Fund food, vaccines and surgery', to: '/donate', img: IMAGES.FEEDING, pos: '50% 55%', span: 'md:col-span-2' },
  { tag: 'Care', title: 'Daily routines for every species', to: '/care-guide', img: IMAGES.RUN_WITH_DOG, pos: '50% 30%', span: 'md:col-span-2' },
];

const PhotoMosaic = () => (
  <div className="grid auto-rows-[190px] grid-cols-2 gap-3 md:grid-cols-4 md:auto-rows-[210px]">
    {TILES.map((t) => (
      <Link
        key={t.tag}
        to={t.to}
        className={cn(
          'group relative overflow-hidden rounded-3xl bg-brand-900 shadow-soft-sm outline-none transition-shadow duration-300 hover:shadow-soft-lg focus-visible:ring-2 focus-visible:ring-brand-400',
          t.span
        )}
      >
        <img
          src={t.img}
          alt=""
          loading="lazy"
          draggable="false"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110"
          style={{ objectPosition: t.pos }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06201A]/90 via-[#06201A]/25 to-transparent transition-opacity duration-300 group-hover:from-[#06201A]/95" />
        <span className="absolute right-3 top-3 flex h-9 w-9 -translate-y-1 items-center justify-center rounded-full bg-white/90 text-brand-800 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="h-4 w-4" />
        </span>
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
          <span className="glass-dark inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white">{t.tag}</span>
          <p className="mt-2 max-w-[28ch] font-display text-base font-semibold leading-snug text-white transition-transform duration-300 group-hover:-translate-y-0.5 sm:text-lg">
            {t.title}
          </p>
        </div>
      </Link>
    ))}
  </div>
);

export default PhotoMosaic;
