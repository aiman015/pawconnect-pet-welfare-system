import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  Ambulance,
  ArrowRight,
  ArrowUpRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  MapPin,
  Quote,
  Siren,
  Sparkles,
  Users,
} from 'lucide-react';
import api from '../api/axios';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import Marquee from '../components/fx/Marquee';
import SpotlightCard from '../components/fx/SpotlightCard';
import HowItWorks from '../components/home/HowItWorks';
import PetOrbit from '../components/home/PetOrbit';
import PhotoMosaic from '../components/home/PhotoMosaic';
import SpeciesExplorer from '../components/home/SpeciesExplorer';
import { Badge, Button, Card, ProgressBar, StarRating } from '../components/ui';
import { IMAGES } from '../constants/images';
import { WELFARE_MODULES } from '../constants/modules';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency, formatRelativeTime } from '../utils/formatters';
import { resolveMediaUrl } from '../utils/media';
import { cn } from '../utils/cn';

const BENTO_SPANS = [
  'lg:col-span-2', '', '',
  '', 'lg:col-span-2', '',
  '', '', 'lg:col-span-2',
  'lg:col-span-4',
];

const CAPABILITIES = [
  'Vaccination reminders', 'Free vet slots', '24/7 emergency clinics', 'Geo-tagged rescue reports',
  'Lost and found matching', 'Adoption compatibility score', 'Foster homes', 'Sponsor a treatment',
  'Volunteer badges', 'Multi-species care guides',
];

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

const TESTIMONIALS = [
  {
    quote:
      'PawConnect kept Milo’s boosters and daily walking schedule on track while helping us book an emergency vet slot in F-7 within minutes.',
    author: 'Aiman Farooq',
    role: 'Pet Owner · Islamabad',
    image: IMAGES.DOG_CAT_FRIENDS,
    rating: 5,
  },
  {
    quote:
      'When we spotted an injured stray near Margalla Road, three volunteers and an on-call vet coordinated transport through the live rescue timeline.',
    author: 'Rohab Israr',
    role: 'Field Rescuer · Sector G-11',
    image: IMAGES.DOG_RECOVERING,
    rating: 5,
  },
  {
    quote:
      'The compatibility matcher showed me why an indoor tabby fit my apartment schedule—our shelter approval arrived the very next afternoon.',
    author: 'Arhama Tariq',
    role: 'Pet Adopter · F-10 Markaz',
    image: IMAGES.CATS_ROOF,
    rating: 5,
  },
];

const PARTNER_CLINICS = [
  { name: 'Pets & Paws Vet Clinic', city: 'F-7 Markaz, Islamabad', badge: '24/7 Triage' },
  { name: 'Capital Care Animal Hospital', city: 'G-10 Markaz, Islamabad', badge: 'Surgery & X-Ray' },
  { name: 'Warm Paws Sanctuary', city: 'Bani Gala, Islamabad', badge: 'Rescue Intake' },
  { name: 'Margalla Avian & Exotics', city: 'F-11, Islamabad', badge: 'Birds & Rabbits' },
];

const HomePage = () => {
  const { user, isAuthenticated } = useAuth();
  const [apiHealth, setApiHealth] = useState({ status: 'checking', database: 'checking' });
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
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.allSettled([api.get('/health'), api.get('/stats/public')]).then(
      ([healthRes, statsRes]) => {
        if (!active) return;

        if (healthRes.status === 'fulfilled') {
          const payload = healthRes.value.data?.data;
          setApiHealth({
            status: payload?.status || 'healthy',
            database: payload?.database || 'connected',
          });
        } else {
          setApiHealth({ status: 'offline', database: 'disconnected' });
        }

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
    setCarouselIdx((prev) => (prev + 1) % featuredAdoptablePets.length);
  };

  const prevCarousel = () => {
    if (!featuredAdoptablePets.length) return;
    setCarouselIdx(
      (prev) => (prev - 1 + featuredAdoptablePets.length) % featuredAdoptablePets.length
    );
  };

  const dashTarget = user?.role === 'admin' ? '/dashboard/admin' : '/dashboard';
  const activeTestimonial = TESTIMONIALS[testimonialIdx % TESTIMONIALS.length];

  return (
    <PageTransition>
      {/* HERO: dark pine canvas, interactive rescue radar */}
      <section className="theme-pine hero-pine relative overflow-hidden text-ink-900">
        <div className="dot-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6 lg:px-8 lg:pb-14 lg:pt-16">
          <div className="grid items-center gap-14 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="glass-dark inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold text-white/85">
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiHealth.status === 'healthy' ? 'bg-success shadow-[0_0_0_4px_rgba(31,157,105,0.25)]' : 'bg-accent-500'
                  }`}
                />
                {apiHealth.status === 'healthy' ? 'Platform online' : 'Connecting to the server'}
              </span>

              <h1 className="mt-6 font-display text-[40px] font-semibold leading-[1.05] tracking-tight text-white text-balance sm:text-6xl">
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
                    <Button variant="accent" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Open my workspace
                    </Button>
                  </Link>
                ) : (
                  <Link to="/register">
                    <Button variant="accent" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Create free account
                    </Button>
                  </Link>
                )}
                <Link
                  to="/emergency"
                  className="inline-flex h-12 items-center gap-2 rounded-2xl border border-white/15 px-5 text-sm font-bold text-white/90 transition hover:border-danger hover:bg-danger/20"
                >
                  <Siren className="h-4 w-4 text-danger" />
                  My pet is in an emergency
                </Link>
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

        <div className="relative border-t border-white/10 bg-black/20 py-4">
          <Marquee>
            {CAPABILITIES.map((c) => (
              <span key={c} className="whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-bold text-white/75">
                {c}
              </span>
            ))}
          </Marquee>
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

      {/* PHOTO MOSAIC */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-900 text-balance sm:text-4xl">
            Start with what you need today
          </h2>
          <p className="mt-2 text-sm text-ink-500">Seven ways to help an animal or care for your own.</p>
        </div>
        <PhotoMosaic />
      </section>

      {/* MODULES BENTO */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-900 text-balance sm:text-4xl">
            Everything an animal and its people need
          </h2>
          <p className="mt-2 text-sm text-ink-500">Ten tools, one account. Pick what you need today.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {WELFARE_MODULES.map((m, i) => {
            const Icon = m.icon;
            const isEmergency = m.color === 'danger';
            const isRescue = m.to === '/rescue';
            const dark = isRescue || i === 9;
            return (
              <SpotlightCard
                key={m.title}
                as={Link}
                to={m.to}
                warm={isEmergency}
                className={cn(
                  'group flex min-h-[188px] flex-col justify-between rounded-3xl border p-6 transition-transform duration-300 hover:-translate-y-1',
                  BENTO_SPANS[i],
                  dark
                    ? 'theme-pine border-white/10 bg-gradient-to-br from-[#14594A] to-[#0A261F] shadow-soft-md'
                    : isEmergency
                      ? 'border-danger/25 bg-gradient-to-br from-danger-50 to-surface shadow-soft-sm dark:from-danger/15'
                      : 'border-line bg-surface shadow-soft-sm'
                )}
              >
                <div className="flex items-start justify-between">
                  <span
                    className={cn(
                      'flex h-12 w-12 items-center justify-center rounded-2xl',
                      dark && 'bg-white/10 text-white',
                      isEmergency && 'bg-danger text-white shadow-[0_8px_20px_-6px_rgba(214,69,69,0.6)]',
                      !dark && !isEmergency && 'bg-brand-50 text-brand-700 dark:bg-brand-900/60 dark:text-brand-200'
                    )}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <ArrowUpRight className="h-5 w-5 text-ink-300 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-500" />
                </div>
                <div className="mt-8">
                  <h3 className="font-display text-xl font-semibold text-ink-900">{m.title}</h3>
                  <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-500">{m.description}</p>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-line bg-surface-2/50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-900 text-balance sm:text-4xl">
              From the first alert to a safe home
            </h2>
            <p className="mt-2 text-sm text-ink-500">Choose a step to see what you will do in the app.</p>
          </div>
          <HowItWorks />
        </div>
      </section>

      {/* 6. Featured Adoptables & Latest Rescue Teaser */}
      {(visibleAdoptables.length > 0 || latestRescueCases.length > 0) && (
        <section className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
          {visibleAdoptables.length > 0 && (
            <div>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <Badge variant="warmth" dot>
                    Adopt &amp; Foster
                  </Badge>
                  <h2 className="mt-2 font-display text-2xl font-bold text-ink-900 sm:text-3xl">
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

              <div className="grid gap-5 md:grid-cols-3">
                {visibleAdoptables.map((pet) => (
                  <Link key={pet._id} to={`/adoption/${pet._id}`}>
                    <Card hoverable padding="p-0" className="overflow-hidden">
                      <SafeImage
                        src={resolveMediaUrl(pet.photos?.[0]) || IMAGES.PLACEHOLDER}
                        alt={pet.name}
                        wrapperClassName="aspect-[16/10] w-full"
                        className="h-full w-full object-cover"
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
                ))}
              </div>
            </div>
          )}

          {latestRescueCases.length > 0 && (
            <div>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <Badge variant="danger" dot>
                    Live Field Cases
                  </Badge>
                  <h2 className="mt-2 font-display text-2xl font-bold text-ink-900 sm:text-3xl">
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
                    <Link key={rc._id} to={`/rescue/${rc._id}`}>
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

      {/* 7. Partner Clinics & Community Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Testimonial Slider */}
          <Card variant="elevated" className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex items-center justify-between">
                <Badge variant="brand">Community Voices</Badge>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setTestimonialIdx((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
                    }
                    aria-label="Previous testimonial"
                    className="rounded-lg border border-line p-1.5 text-ink-500 hover:bg-surface-2 hover:text-ink-900"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTestimonialIdx((i) => (i + 1) % TESTIMONIALS.length)}
                    aria-label="Next testimonial"
                    className="rounded-lg border border-line p-1.5 text-ink-500 hover:bg-surface-2 hover:text-ink-900"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <Quote className="mt-5 h-8 w-8 text-accent-500" aria-hidden="true" />
              <p className="mt-3 font-display text-xl font-medium leading-relaxed text-ink-900">
                “{activeTestimonial.quote}”
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
              <div className="flex items-center gap-3">
                <SafeImage
                  src={activeTestimonial.image}
                  alt={activeTestimonial.author}
                  wrapperClassName="h-11 w-11 rounded-full border border-line"
                  className="h-full w-full object-cover"
                />
                <div>
                  <p className="text-sm font-extrabold text-ink-900">
                    {activeTestimonial.author}
                  </p>
                  <p className="text-xs text-ink-500">{activeTestimonial.role}</p>
                </div>
              </div>
              <StarRating value={activeTestimonial.rating} readonly size="sm" />
            </div>
          </Card>

          {/* Trusted Clinic Strip */}
          <Card variant="subtle" className="lg:col-span-5">
            <div className="flex items-center justify-between">
              <Badge variant="success" dot>
                Verified Care Network
              </Badge>
              <Building2 className="h-5 w-5 text-brand-600 dark:text-brand-300" />
            </div>
            <h3 className="mt-3 font-display text-xl font-bold text-ink-900">
              Partner Clinics &amp; Shelters
            </h3>
            <p className="mt-1 text-xs text-ink-500">
              Verified clinics accepting online slot bookings and rescue triage.
            </p>
            <div className="mt-4 space-y-2.5">
              {PARTNER_CLINICS.map((clinic) => (
                <Link
                  key={clinic.name}
                  to="/vets"
                  className="flex items-center justify-between rounded-xl border border-line bg-surface px-3.5 py-2.5 transition hover:border-brand-300"
                >
                  <div>
                    <p className="text-sm font-bold text-ink-900">{clinic.name}</p>
                    <p className="text-[11px] text-ink-500">{clinic.city}</p>
                  </div>
                  <Badge variant="brand" size="sm">
                    {clinic.badge}
                  </Badge>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* PACK BAND */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="group relative isolate overflow-hidden rounded-[2rem] shadow-soft-lg">
          <img
            src={IMAGES.PACK_BANNER}
            alt="Dogs and cats walking together in a park"
            loading="lazy"
            draggable="false"
            className="h-[300px] w-full object-cover transition-transform duration-[2000ms] ease-out group-hover:scale-105 sm:h-[360px]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06201A]/90 via-[#06201A]/55 to-transparent" />
          <div className="absolute inset-0 flex items-center p-6 sm:p-12">
            <div className="max-w-md">
              <h2 className="font-display text-3xl font-semibold text-white text-balance sm:text-4xl">
                One community for every companion
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
                Dogs, cats, rabbits, birds and more. Owners, vets, rescuers and shelters share the same live board.
              </p>
              <Link to="/register" className="mt-6 inline-block">
                <Button variant="accent" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Join PawConnect
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-4 sm:px-6 lg:px-8">
        <div className="theme-pine hero-pine relative overflow-hidden rounded-[2rem] p-8 shadow-soft-lg sm:p-12">
          <div className="dot-grid pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <span className="glass-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-white/85">
                <Sparkles className="h-3.5 w-3.5 text-accent-300" />
                Two hours a week is enough
              </span>
              <h2 className="mt-4 font-display text-3xl font-semibold text-white text-balance sm:text-4xl">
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
                  src={IMAGES.VOLUNTEER_GROUP}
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
