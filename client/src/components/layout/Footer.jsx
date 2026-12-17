import { Link } from 'react-router-dom';
import { Heart, Mail, MapPin, PhoneCall, ShieldAlert } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';

const Footer = () => {
  return (
    <footer className="theme-pine border-t border-line bg-gradient-to-b from-[#0B2B24] to-[#07201B] text-ink-900">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo showTagline />
            <p className="text-sm leading-relaxed text-ink-700">
              A unified platform for pet care routines, veterinary discovery,
              emergency preparedness, rescue reporting, lost &amp; found reunions,
              and compassionate adoption.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-bold text-ink-700 shadow-soft-xs">
              <Heart className="h-3.5 w-3.5 text-warmth-500" />
              <span>Dogs, cats, birds, rabbits &amp; small pets</span>
            </div>
          </div>

          <div>
            <h4 className="font-display text-base font-bold text-ink-900">
              Pet Care &amp; Vets
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm font-semibold text-ink-700">
              <li>
                <Link to="/pets" className="transition hover:text-brand-600 dark:hover:text-brand-300">
                  My Pet Profiles
                </Link>
              </li>
              <li>
                <Link to="/care-planner" className="transition hover:text-brand-600 dark:hover:text-brand-300">
                  Care Planner &amp; Reminders
                </Link>
              </li>
              <li>
                <Link to="/care-guide" className="transition hover:text-brand-600 dark:hover:text-brand-300">
                  Species Care Guide
                </Link>
              </li>
              <li>
                <Link to="/vets" className="transition hover:text-brand-600 dark:hover:text-brand-300">
                  Veterinary Clinic Finder
                </Link>
              </li>
              <li>
                <Link to="/emergency" className="font-bold text-danger transition hover:underline">
                  Emergency Pet Assistance
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-base font-bold text-ink-900">
              Rescue &amp; Community
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm font-semibold text-ink-700">
              <li>
                <Link to="/rescue" className="transition hover:text-brand-600 dark:hover:text-brand-300">
                  Stray &amp; Rescue Cases
                </Link>
              </li>
              <li>
                <Link to="/lost-found" className="transition hover:text-brand-600 dark:hover:text-brand-300">
                  Lost &amp; Found Matcher
                </Link>
              </li>
              <li>
                <Link to="/adoption" className="transition hover:text-brand-600 dark:hover:text-brand-300">
                  Adoption &amp; Foster
                </Link>
              </li>
              <li>
                <Link to="/donate" className="transition hover:text-brand-600 dark:hover:text-brand-300">
                  Donate &amp; Sponsor
                </Link>
              </li>
              <li>
                <Link to="/volunteer" className="transition hover:text-brand-600 dark:hover:text-brand-300">
                  Volunteer Hub
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-base font-bold text-ink-900">
              Community Support
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-ink-700">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-300" />
                <span>Islamabad &amp; Regional Rescue Network</span>
              </li>
              <li className="flex items-center gap-2.5">
                <PhoneCall className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-300" />
                <span>24/7 Helpline Directory in Emergency</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-300" />
                <span>support@pawconnect.org</span>
              </li>
              <li>
                <Link
                  to="/rescue/report"
                  className="mt-1 inline-flex items-center gap-2 rounded-xl bg-danger-50 px-3.5 py-2 text-xs font-extrabold text-danger transition hover:bg-danger hover:text-white dark:bg-danger/15"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>Report Injured Stray Now</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-line pt-6 text-xs text-ink-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} PawConnect – Pet Welfare &amp; Care
            System. Built for animal welfare &amp; community rescue.
          </p>
          <p className="font-semibold text-ink-700">
            Simulated donations · Demo-safe local authentication
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
