import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Ambulance,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  MapPin,
  Users,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import HowItWorks from '../components/home/HowItWorks';
import PetOrbit from '../components/home/PetOrbit';
import PhotoMosaic from '../components/home/PhotoMosaic';
import SpeciesExplorer from '../components/home/SpeciesExplorer';
import { Badge, Button, Card, ProgressBar } from '../components/ui';
import { IMAGES } from '../constants/images';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency, formatRelativeTime } from '../utils/formatters';
import { resolveMediaUrl } from '../utils/media';

const AnimatedCounter = ({ value = 0, prefix = '', suffix = '' }) => {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(Number(value) || 0);

  useEffect(() => {
    const target = Number(value) || 0;
    if (prefersReduced || target === 0) {
      setDisplay(target);
      return undefined;
    }
    let raf;
    const duration = 650;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, prefersReduced]);

  return (
    <span>
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
};

const SLIDE = {
  enter: (x) => ({ x, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (x) => ({ x: -x, opacity: 0 }),
};

const PARTNER_CLINICS = [
  { name: 'Pets & Paws Vet Clinic', city: 'F-7 Markaz, Islamabad', badge: '24/7 Triage' },
  { name: 'Capital Care Animal Hospital', city: 'G-10 Markaz, Islamabad', badge: 'Surgery & X-Ray' },
  { name: 'Warm Paws Sanctuary', city: 'Bani Gala, Islamabad', badge: 'Rescue Intake' },
  { name: 'Margalla Avian & Exotics', city: 'F-11, Islamabad', badge: 'Birds & Rabbits' },
];

const HomePage = () => {
  const { user, isAuthenticated } = useAuth();
  const [publicData, setPublicData] = useState({
    stats: {
      petsCount: 0,
      rescuesTotal: 0,
      adoptableAvailableCount: 0,
      clinicsCount: 0,
      donationsTotal: 0,
      volunteersCount: 0,
      reunitedCount: 0,
    },
    featuredAdoptablePets: [],
    latestRescueCases: [],
  });
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    Promise.allSettled([api.get('/stats/public')]).then(
      ([statsRes]) => {
        if (!active) return;


        if (statsRes.status === 'fulfilled') {
          const d = statsRes.value.data?.data;
          if (d) {
            setPublicData({
              stats: d.stats || {},
              featuredAdoptablePets: d.featuredAdoptablePets || [],
              latestRescueCases: d.latestRescueCases || [],
            });
          }
        }
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const { stats, featuredAdoptablePets, latestRescueCases } = publicData;
  const visibleAdoptables =
    featuredAdoptablePets.length > 0
      ? featuredAdoptablePets.slice(carouselIdx, carouselIdx + 3).length === 3
        ? featuredAdoptablePets.slice(carouselIdx, carouselIdx + 3)
        : [
            ...featuredAdoptablePets.slice(carouselIdx),
            ...featuredAdoptablePets.slice(
              0,
              Math.max(0, 3 - (featuredAdoptablePets.length - carouselIdx))
            ),
          ].slice(0, featuredAdoptablePets.length)
      : [];

  const nextCarousel = () => {
    if (!featuredAdoptablePets.length) return;
    setDirection(1);
    setCarouselIdx((prev) => (prev + 1) % featuredAdoptablePets.length);
  };

  const prevCarousel = () => {
    if (!featuredAdoptablePets.length) return;
    setDirection(-1);
    setCarouselIdx(
      (prev) => (prev - 1 + featuredAdoptablePets.length) % featuredAdoptablePets.length
    );
  };

  const shift = reduceMotion ? 0 : direction * 80;

  const dashTarget = user?.role === 'admin' ? '/dashboard/admin' : '/dashboard';

  return (
    <PageTransition>
      {/* HERO: dark pine canvas, interactive rescue radar */}
      <section className="theme-pine hero-pine relative overflow-hidden text-ink-900">
        <div className="dot-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6 lg:px-8 lg:pb-14 lg:pt-16">
          <div className="grid items-center gap-14 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h1 className="font-display text-[40px] font-semibold leading-[1.05] tracking-tight text-white text-balance sm:text-6xl">
                Help for any animal, in minutes.
              </h1>

              <p className="mt-5 max-w-lg text-base leading-relaxed text-white/70 sm:text-lg">
                Report a stray, book a vet, track a rescue or adopt a pet. Owners,
                vets, rescuers and shelters all work from the same live board.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/rescue/report">
                  <Button variant="warmth" size="lg" leftIcon={<Ambulance className="h-4 w-4" />}>
                    Report a stray
                  </Button>
                </Link>
                {isAuthenticated ? (
                  <Link to={dashTarget}>
                    <Button variant="outline" size="lg" className="!border-white/40 !bg-transparent !text-white hover:!bg-white/10" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Open my workspace
                    </Button>
                  </Link>
                ) : (
                  <Link to="/register">
                    <Button variant="outline" size="lg" className="!border-white/40 !bg-transparent !text-white hover:!bg-white/10" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Create free account
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            <div className="relative lg:col-span-6">
              <PetOrbit />
            </div>
          </div>

          {/* live numbers */}
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ['Pets with a passport', <AnimatedCounter key="a" value={stats.petsCount} />],
              ['Rescue cases logged', <AnimatedCounter key="b" value={stats.rescuesTotal} />],
              ['Pets waiting for a home', <AnimatedCounter key="c" value={stats.adoptableAvailableCount} />],
              ['Raised for treatment', <span key="d">{formatCurrency(stats.donationsTotal || 0)}</span>],
            ].map(([label, val]) => (
              <div key={label} className="glass-dark rounded-2xl px-5 py-4">
                <p className="font-display text-3xl font-semibold text-white">{val}</p>
                <p className="mt-0.5 text-xs font-semibold text-white/60">{label}</p>
              </div>
            ))}
          </div>
        </div>

      </section>

      {/* PHOTO MOSAIC */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-900 text-balance sm:text-4xl">
            Start with what you need today
          </h2>
          <p className="mt-2 text-sm text-ink-500">Seven ways to help an animal or care for your own.</p>
        </div>
        <PhotoMosaic />
      </section>

      {/* 6. Featured Adoptables & Latest Rescue Teaser */}
      {(visibleAdoptables.length > 0 || latestRescueCases.length > 0) && (
        <section className="mx-auto max-w-7xl space-y-16 px-4 py-16 sm:px-6 lg:px-8">
          {visibleAdoptables.length > 0 && (
            <div>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-900 text-balance sm:text-4xl">
                    Companions ready for loving homes
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={prevCarousel}
                    aria-label="Previous adoptables"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-700 hover:bg-surface-2"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextCarousel}
                    aria-label="Next adoptables"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-700 hover:bg-surface-2"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <Link to="/adoption">
                    <Button variant="outline" size="sm">
                      View All
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="relative -mx-2 grid gap-5 overflow-hidden px-2 py-2 md:grid-cols-3">
                <AnimatePresence mode="popLayout" initial={false} custom={shift}>
                {visibleAdoptables.map((pet) => (
                  <motion.div
                    key={pet._id}
                    layout={!reduceMotion}
                    custom={shift}
                    variants={SLIDE}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    whileHover={reduceMotion ? undefined : { y: -6 }}
                    transition={{ duration: 0.35 }}
                  >
                  <Link to={`/adoption/${pet._id}`} className="group block">
                    <Card hoverable padding="p-0" className="overflow-hidden">
                      <SafeImage
                        src={resolveMediaUrl(pet.photos?.[0]) || IMAGES.ADOPTION}
                        alt={pet.name}
                        wrapperClassName="aspect-[16/10] w-full overflow-hidden"
                        className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                      />
                      <div className="p-5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-xl font-bold text-ink-900">
                            {pet.name}
                          </h3>
                          <Badge variant="brand" size="sm" className="capitalize">
                            {pet.species}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-ink-500">
                          {pet.breed || 'Mixed Breed'} · {pet.age || 'Young'} ·{' '}
                          {pet.city || 'Islamabad'}
                        </p>
                      </div>
                    </Card>
                  </Link>
                  </motion.div>
                ))}
                </AnimatePresence>
              </div>
            </div>
          )}

          {latestRescueCases.length > 0 && (
            <div>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-900 text-balance sm:text-4xl">
                    Recent rescue reports &amp; treatments
                  </h2>
                </div>
                <Link to="/rescue">
                  <Button variant="outline" size="sm" rightIcon={<MapPin className="h-4 w-4" />}>
                    Open Live Map
                  </Button>
                </Link>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {latestRescueCases.slice(0, 3).map((rc) => {
                  const target = rc.donation?.target || 0;
                  const collected = rc.donation?.collected || 0;
                  return (
                    <Link
                      key={rc._id}
                      to={`/rescue/${rc._id}`}
                      className="block transition-transform duration-300 motion-safe:hover:-translate-y-1.5"
                    >
                      <Card hoverable className="flex h-full flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <Badge
                              variant={
                                rc.urgency === 'critical' || rc.urgency === 'high'
                                  ? 'danger'
                                  : 'accent'
                              }
                              size="sm"
                              dot
                            >
                              {rc.urgency} urgency
                            </Badge>
                            <span className="text-[11px] font-semibold text-ink-500">
                              {formatRelativeTime(rc.createdAt)}
                            </span>
                          </div>
                          <h3 className="mt-3 font-display text-lg font-bold capitalize text-ink-900">
                            {rc.animalType} · {rc.condition?.replace(/-/g, ' ')}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-sm text-ink-500">
                            {rc.description}
                          </p>
                          <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-ink-700">
                            <MapPin className="h-3.5 w-3.5 text-brand-600" />
                            {rc.location?.address || rc.location?.city || 'Islamabad'}
                          </p>
                        </div>
                        {target > 0 && (
                          <div className="mt-4 border-t border-line pt-3">
                            <ProgressBar
                              value={collected}
                              max={target}
                              size="sm"
                              label={`${formatCurrency(collected)} raised`}
                            />
                          </div>
                        )}
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* HOW IT WORKS */}
      <section className="theme-pine bg-gradient-to-b from-[#0B2B24] to-[#07201B]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-900 text-balance sm:text-4xl">
              From the first alert to a safe home
            </h2>
            <p className="mt-2 text-sm text-ink-500">Three steps, from your pet’s first record to a new home.</p>
          </div>
          <HowItWorks />
        </div>
      </section>

      {/* SPECIES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-900 text-balance sm:text-4xl">
              Care guides for seven kinds of companion
            </h2>
            <p className="mt-2 text-sm text-ink-500">Hover or tap a species to see what its guide covers.</p>
          </div>
          <Link to="/care-guide" className="inline-flex items-center gap-1 text-sm font-bold text-brand-600 hover:text-brand-700 dark:text-brand-300">
            All care guides <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
        <SpeciesExplorer />
      </section>

      {/* 7. Partner Clinics */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-6 lg:grid-cols-12">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6 }}
            className="group relative isolate flex min-h-[340px] flex-col justify-end overflow-hidden rounded-3xl p-7 shadow-soft-lg lg:col-span-5"
          >
            <img
              src={IMAGES.HOSPITAL}
              alt=""
              loading="lazy"
              className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-105"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#06201A] via-[#06201A]/60 to-transparent" />
            <h2 className="font-display text-3xl font-semibold text-white text-balance sm:text-4xl">
              Partner Clinics &amp; Shelters
            </h2>
            <p className="mt-2 text-sm text-white/85">
              Verified clinics accepting online slot bookings and rescue triage.
            </p>
          </motion.div>

          <ul className="flex flex-col justify-center gap-3 lg:col-span-7">
            {PARTNER_CLINICS.map((clinic, i) => (
              <motion.li
                key={clinic.name}
                initial={reduceMotion ? false : { opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.45, delay: i * 0.12 }}
              >
                <Link
                  to="/vets"
                  className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-soft-sm transition duration-300 hover:border-brand-500 hover:shadow-soft-md motion-safe:hover:translate-x-2"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-ink-900">{clinic.name}</span>
                    <span className="block text-xs text-ink-500">{clinic.city}</span>
                  </span>
                  <Badge variant="brand" size="sm">
                    {clinic.badge}
                  </Badge>
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-brand-500 transition-transform duration-300 group-hover:translate-x-1 sm:block" />
                </Link>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="theme-pine hero-pine relative overflow-hidden rounded-[2rem] p-8 shadow-soft-lg sm:p-12">
          <div className="dot-grid pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h2 className="font-display text-3xl font-semibold text-white text-balance sm:text-4xl">
                Take a rescue shift, or fund one operation
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
                Volunteers drive injured animals to clinics, foster recovering pets and
                feed strays. Donors cover surgery and vaccines with a visible progress bar.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/volunteer">
                  <Button variant="accent" leftIcon={<Users className="h-4 w-4" />}>
                    Find a volunteer shift
                  </Button>
                </Link>
                <Link to="/donate">
                  <Button variant="warmth" leftIcon={<HeartHandshake className="h-4 w-4" />}>
                    Back a campaign
                  </Button>
                </Link>
              </div>
            </div>
            <div className="hidden lg:col-span-4 lg:block">
              <div className="float-slow overflow-hidden rounded-3xl border border-white/15 shadow-soft-lg">
                <SafeImage
                  src={IMAGES.VOLUNTEER}
                  alt="Volunteers caring for shelter animals"
                  wrapperClassName="aspect-[4/3] w-full"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
};

export default HomePage;
