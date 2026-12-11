import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CalendarHeart, Heart, PawPrint, ShieldPlus, Stethoscope } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { cn } from '../../utils/cn';
import { useSpotlight } from '../../hooks/useSpotlight';
import PetOrbit from '../home/PetOrbit';

const FEATURES = [
  { label: 'Care plans', icon: CalendarHeart, text: 'Vaccines, feeding and grooming reminders for every pet.' },
  { label: 'Vet finder', icon: Stethoscope, text: 'Find an open clinic and book a free slot.' },
  { label: 'Rescue', icon: ShieldPlus, text: 'Report a stray and follow it from street to safety.' },
  { label: 'Adopt', icon: Heart, text: 'See how well a pet fits your home before you apply.' },
];

const AuthLayout = ({
  title,
  subtitle,
  children,
  tagline = 'Every pet deserves a safe home and caring hands.',
  maxWidthClass = 'max-w-[460px]',
  compact = false,
}) => {
  const [feature, setFeature] = useState(0);
  const onMove = useSpotlight();

  useEffect(() => {
    const t = setInterval(() => setFeature((f) => (f + 1) % FEATURES.length), 3200);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="bg-paw-pattern min-h-screen lg:grid lg:h-screen lg:min-h-0 lg:grid-cols-[1.05fr_1fr] lg:overflow-hidden">
      {/* Left: deep pine panel, interactive */}
      <aside
        onMouseMove={onMove}
        className="theme-pine hero-pine spotlight relative hidden overflow-hidden text-white lg:flex lg:h-screen lg:min-h-0 lg:flex-col lg:justify-between lg:px-10 lg:py-7 xl:px-12"
      >
        <div className="dot-grid pointer-events-none absolute inset-0" aria-hidden="true" />

        <div className="relative space-y-4">
          <Link to="/" className="inline-flex items-center gap-3 font-display text-3xl font-semibold text-white">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm">
              <PawPrint className="h-6 w-6 text-white" />
            </span>
            <span>PawConnect</span>
          </Link>
          <h2 className="max-w-[20ch] font-display text-3xl font-semibold leading-[1.1] text-white text-balance xl:text-4xl">
            {tagline}
          </h2>
        </div>

        <div className="relative mx-auto flex min-h-0 w-full flex-1 items-center justify-center py-2">
          <PetOrbit showCaption={false} showChips={false} className="!mx-auto !w-full !max-w-[min(540px,56vh)]" />
        </div>

        <div className="relative space-y-3">
          <div className="glass-dark rounded-2xl p-4">
            {FEATURES.map((f, i) => {
              if (i !== feature) return null;
              const Icon = f.icon;
              return (
                <div key={f.label} className="pop-in flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500/30 text-brand-100">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-lg font-semibold">{f.label}</p>
                    <p className="mt-0.5 text-sm text-white/70">{f.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex gap-2" role="tablist" aria-label="Feature highlights">
            {FEATURES.map((f, i) => (
              <button
                key={f.label}
                type="button"
                role="tab"
                aria-selected={i === feature}
                aria-label={f.label}
                onClick={() => setFeature(i)}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-all duration-300',
                  i === feature ? 'bg-accent-500' : 'bg-white/20 hover:bg-white/35'
                )}
              />
            ))}
          </div>
        </div>
      </aside>

      {/* Right: form */}
      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-5 sm:px-6 lg:h-screen lg:min-h-0 lg:overflow-y-auto lg:px-8 lg:py-2">
        <div className={`w-full ${maxWidthClass}`}>
          <div className={`flex items-center justify-between ${compact ? "mb-2" : "mb-4"}`}>
            <div className="lg:hidden">
              <BrandLogo showTagline />
            </div>
            <Link
              to="/"
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-brand-700 transition hover:bg-surface-2 dark:text-brand-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to home
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={`rounded-3xl border border-line bg-surface shadow-soft-lg ${compact ? "p-4 sm:p-6 lg:p-5" : "p-6 sm:p-8"}`}
          >
            <div className={`${compact ? "mb-3" : "mb-5"}`}>
              <h1 className={`font-display font-semibold leading-tight text-brand-700 dark:text-brand-200 ${compact ? "text-2xl" : "text-[30px]"}`}>
                {title}
              </h1>
              {subtitle && <p className="mt-1.5 text-sm text-ink-500">{subtitle}</p>}
            </div>
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default AuthLayout;