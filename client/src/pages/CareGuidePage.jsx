import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Brain,
  Car,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gauge,
  HeartPulse,
  Home,
  ListChecks,
  RotateCcw,
  Scissors,
  Search,
  ShieldAlert,
  Sparkles,
  Square,
  Stethoscope,
  Syringe,
  Utensils,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import api from '../api/axios';
import PageBanner from '../components/layout/PageBanner';
import { IMAGES } from '../constants/images';
import PageTransition from '../components/common/PageTransition';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
} from '../components/ui';
import {
  AGE_CATEGORY_FILTERS,
  CARE_GUIDES_STATIC,
  CARE_TOPIC_FILTERS,
  GUIDE_SPECIES_META,
} from '../data/careGuides';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { cn } from '../utils/cn';

// An icon and colour for each care topic, so the list is easy to scan.
const TOPIC_STYLE = {
  foodAndNutrition: { icon: Utensils, tone: 'bg-brand-50 text-brand-700' },
  feedingRoutine: { icon: Clock, tone: 'bg-brand-50 text-brand-700' },
  exerciseAndPlay: { icon: Activity, tone: 'bg-brand-50 text-brand-700' },
  grooming: { icon: Scissors, tone: 'bg-brand-50 text-brand-700' },
  habitat: { icon: Home, tone: 'bg-brand-50 text-brand-700' },
  hygieneAndCleaning: { icon: Sparkles, tone: 'bg-brand-50 text-brand-700' },
  basicBehavior: { icon: Brain, tone: 'bg-brand-50 text-brand-700' },
  vaccinationAndPreventiveCare: { icon: Syringe, tone: 'bg-brand-50 text-brand-700' },
  travelAndSafetyTips: { icon: Car, tone: 'bg-brand-50 text-brand-700' },
};
const DEFAULT_TOPIC_STYLE = { icon: BookOpen, tone: 'bg-brand-50 text-brand-700' };

// Zoom each small round chip photo onto the animal's face.
const CHIP_FOCUS = {
  dog: { pos: '48% 14%', zoom: 1.9 },
  cat: { pos: '52% 64%', zoom: 2.6 },
  rabbit: { pos: '60% 42%', zoom: 1.7 },
  bird: { pos: '45% 8%', zoom: 2.2 },
  default: { pos: '50% 50%', zoom: 1.15 },
};

// Where to aim the big species photo so the animal's head is in view.
const HERO_FOCUS = {
  dog: '50% 4%',
  cat: '50% 78%',
  rabbit: '55% 45%',
  bird: '60% 15%',
  default: '50% 40%',
};

// Round progress for the checklists ("17%", "3 of 6").
const ProgressRing = ({ pct, caption, size = 150, stroke = 12, color = '#1f6f5c' }) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-ink-700/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * pct) / 100}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl font-extrabold text-ink-900">{pct}%</span>
        <span className="text-[11px] font-bold text-ink-700">{caption}</span>
      </div>
    </div>
  );
};

const CareGuidePage = () => {
  const [guides, setGuides] = useState(CARE_GUIDES_STATIC);
  const [selectedSpecies, setSelectedSpecies] = useState('dog');
  const [ageFilter, setAgeFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTopicKey, setActiveTopicKey] = useState('foodAndNutrition');
  const [view, setView] = useState('topics'); // 'topics' | 'first' | 'emergency'
  // Topics already opened, per species (kept in this browser).
  const [readTopics, setReadTopics] = useLocalStorage('pawconnect_care_guide_read', {});

  const [checkedItems, setCheckedItems] = useLocalStorage(
    'pawconnect_care_guide_checklists',
    {}
  );

  useEffect(() => {
    let active = true;
    api
      .get('/guides')
      .then((res) => {
        if (!active) return;
        const apiGuides = res.data?.data?.guides;
        if (Array.isArray(apiGuides) && apiGuides.length > 0) {
          setGuides(apiGuides);
        }
      })
      .catch(() => {
        // Fallback gracefully to bundled CARE_GUIDES_STATIC
      });
    return () => {
      active = false;
    };
  }, []);

  const currentGuide = useMemo(() => {
    return (
      guides.find((g) => g.species === selectedSpecies) ||
      CARE_GUIDES_STATIC.find((g) => g.species === selectedSpecies) ||
      guides[0]
    );
  }, [guides, selectedSpecies]);

  const filteredTopics = useMemo(() => {
    if (!currentGuide?.topics) return [];
    const q = searchQuery.trim().toLowerCase();

    return currentGuide.topics.filter((topic) => {
      if (topicFilter !== 'all' && topic.key !== topicFilter) {
        return false;
      }
      if (!q) return true;
      const ageText =
        ageFilter !== 'all' ? topic.ageSpecific?.[ageFilter] || '' : '';
      return (
        topic.title.toLowerCase().includes(q) ||
        topic.summary.toLowerCase().includes(q) ||
        topic.tips.some((t) => t.toLowerCase().includes(q)) ||
        ageText.toLowerCase().includes(q)
      );
    });
  }, [currentGuide, topicFilter, searchQuery, ageFilter]);


  const toggleCheckItem = (listType, idx) => {
    const key = `${selectedSpecies}:${listType}:${idx}`;
    setCheckedItems((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const resetSpeciesChecklists = () => {
    setCheckedItems((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith(`${selectedSpecies}:`)) {
          delete next[k];
        }
      });
      return next;
    });
  };

  const firstTimeList = currentGuide?.firstTimeOwnerChecklist || [];
  const emergencyList = currentGuide?.emergencyPreparednessChecklist || [];

  const firstTimeDone = firstTimeList.filter(
    (_, idx) => checkedItems[`${selectedSpecies}:first:${idx}`]
  ).length;
  const emergencyDone = emergencyList.filter(
    (_, idx) => checkedItems[`${selectedSpecies}:emergency:${idx}`]
  ).length;

  // One topic is shown at a time; if a search or filter hides it, show the first match.
  const activeIndex = Math.max(0, filteredTopics.findIndex((t) => t.key === activeTopicKey));
  const activeTopic = filteredTopics[activeIndex] || null;
  const readCount = (currentGuide?.topics || []).filter(
    (t) => readTopics[`${selectedSpecies}:${t.key}`]
  ).length;

  useEffect(() => {
    if (view !== 'topics' || !activeTopic) return;
    const k = `${selectedSpecies}:${activeTopic.key}`;
    if (!readTopics[k]) setReadTopics((prev) => ({ ...prev, [k]: true }));
  }, [view, activeTopic, selectedSpecies, readTopics, setReadTopics]);

  const speciesMeta =
    GUIDE_SPECIES_META.find((m) => m.species === selectedSpecies) || GUIDE_SPECIES_META[0];
  const totalItems = firstTimeList.length + emergencyList.length;
  const readiness = totalItems
    ? Math.round(((firstTimeDone + emergencyDone) / totalItems) * 100)
    : 0;

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <PageBanner
        image={IMAGES.CARE_GUIDE}
        imagePos="50% 30%"
        badge="Species Handbook"
        title="Pet Care Guide"
        subtitle="Food, home, grooming and health tips for each kind of pet, with checklists you can tick off as you get ready."
        actions={
          <Link to="/vets">
            <Button variant="outline" leftIcon={<Stethoscope className="h-4 w-4" />}>
              Find a Veterinarian
            </Button>
          </Link>
        }
      />

      {/* Species picker */}
      <div className="flex gap-3 overflow-x-auto pb-1">
        {GUIDE_SPECIES_META.map((item) => {
          const active = selectedSpecies === item.species;
          return (
            <button
              key={item.species}
              type="button"
              onClick={() => setSelectedSpecies(item.species)}
              className={cn(
                'flex shrink-0 items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-4 text-sm font-bold transition',
                active
                  ? 'border-brand-500 bg-brand-500 text-white shadow-soft'
                  : 'border-line bg-surface text-ink-900 hover:border-brand-500/50'
              )}
            >
              <span className={cn('h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2', active ? 'ring-white/70' : 'ring-line')}>
                <img
                  src={item.image}
                  alt=""
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = IMAGES.PLACEHOLDER;
                  }}
                  className="h-full w-full object-cover"
                  style={{
                    objectPosition: (CHIP_FOCUS[item.species] || CHIP_FOCUS.default).pos,
                    transformOrigin: (CHIP_FOCUS[item.species] || CHIP_FOCUS.default).pos,
                    transform: `scale(${(CHIP_FOCUS[item.species] || CHIP_FOCUS.default).zoom})`,
                  }}
                />
              </span>
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Selected species overview */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="grid md:grid-cols-12">
          <div className="relative h-56 md:col-span-4 md:h-auto">
            <div className="absolute inset-0">
              <img
                src={speciesMeta.image}
                alt={speciesMeta.label}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = IMAGES.PLACEHOLDER;
                }}
                className="h-full w-full object-cover"
                style={{ objectPosition: HERO_FOCUS[selectedSpecies] || HERO_FOCUS.default }}
              />
            </div>
          </div>
          <div className="space-y-5 p-6 sm:p-7 md:col-span-8">
            <div>
              <h2 className="font-display text-3xl font-extrabold text-ink-900">
                {currentGuide?.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">{currentGuide?.overview}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: Gauge, label: 'Care level', value: currentGuide?.difficulty || '—' },
                { icon: HeartPulse, label: 'Lifespan', value: currentGuide?.lifespan || '—' },
                { icon: BookOpen, label: 'Topics read', value: `${readCount} of ${currentGuide?.topics?.length || 0}` },
                { icon: ListChecks, label: 'You are ready', value: `${readiness}%` },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-2xl bg-surface-2/60 p-3">
                  <Icon className="h-4 w-4 text-brand-500" />
                  <p className="mt-1.5 text-[10px] font-extrabold uppercase tracking-wider text-ink-500">{label}</p>
                  <p className="text-sm font-bold text-ink-900">{value}</p>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-accent-50 px-3 py-2.5 text-xs text-ink-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent-700" />
              <span>
                This guide does not diagnose illness or replace a vet. Contact a veterinarian or an
                emergency clinic when your pet is unwell.
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Filters */}
      <div className="grid gap-3 md:grid-cols-12">
        <div className="md:col-span-6">
          <Input
            placeholder="Search tips: vaccines, food, habitat…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="md:col-span-3">
          <Select value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)} options={CARE_TOPIC_FILTERS} />
        </div>
        <div className="md:col-span-3">
          <Select value={ageFilter} onChange={(e) => setAgeFilter(e.target.value)} options={AGE_CATEGORY_FILTERS} />
        </div>
      </div>

      {ageFilter !== 'all' && currentGuide?.ageProfiles?.[ageFilter] && (
        <div className="rounded-2xl border border-success/35 bg-success-50 p-4 text-sm">
          <p className="font-extrabold text-success-700">
            Life stage: {currentGuide.ageProfiles[ageFilter].label}
          </p>
          <p className="mt-1 text-ink-900">{currentGuide.ageProfiles[ageFilter].focus}</p>
        </div>
      )}

      {/* Section tabs: topics or one of the checklists */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-2xl border border-line bg-surface-2/60 p-1">
          {[
            { id: 'topics', label: `Care topics (${filteredTopics.length})`, icon: BookOpen },
            { id: 'first', label: `First-time checklist ${firstTimeDone}/${firstTimeList.length}`, icon: ListChecks },
            { id: 'emergency', label: `Emergency kit ${emergencyDone}/${emergencyList.length}`, icon: ShieldAlert },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition',
                view === id ? 'bg-brand-500 text-white shadow-soft' : 'text-ink-700 hover:text-ink-900'
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
        {view !== 'topics' && (
          <Button variant="ghost" size="sm" onClick={resetSpeciesChecklists} leftIcon={<RotateCcw className="h-3.5 w-3.5" />}>
            Reset checklists
          </Button>
        )}
      </div>

      {view === 'topics' &&
        (filteredTopics.length === 0 ? (
          <EmptyState
            title="No matching care topics"
            description="Try another keyword or reset your topic filter."
            actionLabel="Show All Topics"
            onAction={() => {
              setSearchQuery('');
              setTopicFilter('all');
              setAgeFilter('all');
            }}
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Topic menu */}
            <nav className="flex gap-2 overflow-x-auto pb-1 lg:col-span-4 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:pb-0">
              {filteredTopics.map((topic) => {
                const { icon: TopicIcon, tone } = TOPIC_STYLE[topic.key] || DEFAULT_TOPIC_STYLE;
                const active = activeTopic?.key === topic.key;
                return (
                  <button
                    key={topic.key}
                    type="button"
                    onClick={() => setActiveTopicKey(topic.key)}
                    className={cn(
                      'flex shrink-0 items-center gap-3 rounded-xl border px-3 py-2 text-left transition lg:w-full',
                      active
                        ? 'border-brand-500 bg-brand-500 text-white shadow-soft'
                        : 'border-line bg-surface text-ink-900 hover:border-brand-500/40'
                    )}
                  >
                    <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', active ? 'bg-white/15 text-white' : tone)}>
                      <TopicIcon className="h-4 w-4" />
                    </span>
                    <span className="flex-1 text-sm font-bold">{topic.title}</span>
                    {readTopics[`${selectedSpecies}:${topic.key}`] && !active ? (
                      <CheckSquare className="hidden h-4 w-4 text-success-700 lg:block" />
                    ) : (
                      <ChevronRight className={cn('hidden h-4 w-4 lg:block', active ? 'text-white' : 'text-ink-500')} />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Topic panel */}
            {activeTopic && (() => {
              const { icon: TopicIcon } = TOPIC_STYLE[activeTopic.key] || DEFAULT_TOPIC_STYLE;
              const stageTip = ageFilter !== 'all' ? activeTopic.ageSpecific?.[ageFilter] : '';
              const prev = filteredTopics[activeIndex - 1];
              const next = filteredTopics[activeIndex + 1];
              const pct = Math.round(((activeIndex + 1) / filteredTopics.length) * 100);
              return (
                <div className="lg:col-span-8">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${selectedSpecies}-${activeTopic.key}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                      className="h-full"
                    >
                      <Card padding="p-6 sm:p-8" className="flex h-full flex-col">
                        {/* Title + topic progress */}
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-3">
                              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                                <TopicIcon className="h-5 w-5" />
                              </span>
                              <h3 className="font-display text-2xl font-extrabold text-ink-900 sm:text-3xl">
                                {activeTopic.title}
                              </h3>
                            </div>
                            <p className="mt-2 max-w-xl text-sm text-ink-700">{activeTopic.summary}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-extrabold uppercase tracking-wider text-brand-700">
                              Topic {activeIndex + 1} of {filteredTopics.length}
                            </p>
                            <div className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-brand-50">
                              <div className="h-full rounded-full bg-brand-500 transition-all duration-500" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        </div>

                        {/* Step-by-step timeline */}
                        <ol className="relative mb-6 mt-7 space-y-4 pl-12">
                          <span className="absolute bottom-4 left-[15px] top-4 w-0.5 bg-brand-500/20" aria-hidden="true" />
                          {activeTopic.tips.map((tip, i) => (
                            <motion.li
                              key={tip}
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.06 * i, duration: 0.25 }}
                              className="relative"
                            >
                              <span className="absolute -left-12 top-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-brand-500 bg-ivory text-sm font-extrabold text-brand-700">
                                {i + 1}
                              </span>
                              <div className="rounded-2xl border border-line bg-surface-2/40 px-4 py-3">
                                {i === 0 && (
                                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700">
                                    Most important
                                  </p>
                                )}
                                <p className="text-[15px] leading-relaxed text-ink-900">{tip}</p>
                              </div>
                            </motion.li>
                          ))}
                        </ol>

                        {stageTip && (
                          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-brand-500/20 bg-brand-50/60 p-4 text-sm">
                            <HeartPulse className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                            <p>
                              <span className="font-extrabold text-brand-700">For this age: </span>
                              <span className="text-ink-900">{stageTip}</span>
                            </p>
                          </div>
                        )}

                        {/* Previous / next */}
                        <div className="mt-auto flex items-center justify-between border-t border-line pt-4 text-sm font-bold">
                          {prev ? (
                            <button type="button" onClick={() => setActiveTopicKey(prev.key)} className="inline-flex items-center gap-1 text-brand-700 hover:underline">
                              <ChevronLeft className="h-4 w-4" /> {prev.title}
                            </button>
                          ) : (
                            <span />
                          )}
                          {next ? (
                            <button type="button" onClick={() => setActiveTopicKey(next.key)} className="inline-flex items-center gap-1 text-brand-700 hover:underline">
                              {next.title} <ChevronRight className="h-4 w-4" />
                            </button>
                          ) : (
                            <button type="button" onClick={() => setView('first')} className="inline-flex items-center gap-1 text-brand-700 hover:underline">
                              Go to checklist <ChevronRight className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </Card>
                    </motion.div>
                  </AnimatePresence>
                </div>
              );
            })()}
          </div>
        ))}

      {view !== 'topics' && (() => {
        const isFirst = view === 'first';
        const items = isFirst ? firstTimeList : emergencyList;
        const done = isFirst ? firstTimeDone : emergencyDone;
        const pct = items.length ? Math.round((done / items.length) * 100) : 0;
        return (
          <Card padding="p-0" className="overflow-hidden">
            <div className={cn('grid gap-6 p-6 sm:p-8 md:grid-cols-12', 'bg-brand-50/40')}>
              <div className="flex flex-col items-center justify-center gap-3 text-center md:col-span-4">
                <ProgressRing pct={pct} caption={`${done} of ${items.length} done`} color="#1f6f5c" />
                <div>
                  <Badge variant={isFirst ? 'success' : 'danger'} size="sm">
                    {isFirst ? 'Before you bring them home' : 'Keep packed'}
                  </Badge>
                  <h3 className="mt-2 font-display text-2xl font-extrabold text-ink-900">
                    {isFirst ? 'First-Time Owner Checklist' : 'Emergency Kit Checklist'}
                  </h3>
                  <p className="mt-1 text-xs text-ink-700">
                    {pct === 100
                      ? 'All done. You are ready!'
                      : isFirst
                      ? `Tick what you already have for your ${speciesMeta.label.toLowerCase()}.`
                      : 'Keep these together so you can leave quickly in an emergency.'}
                  </p>
                </div>
              </div>
              <div className="grid content-start gap-3 sm:grid-cols-2 md:col-span-8">
                {items.map((item, idx) => {
                  const listType = isFirst ? 'first' : 'emergency';
                  const checked = Boolean(checkedItems[`${selectedSpecies}:${listType}:${idx}`]);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleCheckItem(listType, idx)}
                      className={cn(
                        'flex items-start gap-3 rounded-2xl border-2 p-4 text-left text-sm font-bold transition',
                        checked
                          ? 'border-success bg-success-50 text-success-700'
                          : 'border-line bg-ivory text-ink-900 hover:border-brand-500/50'
                      )}
                    >
                      {checked ? (
                        <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-success-700" />
                      ) : (
                        <Square className={cn('mt-0.5 h-5 w-5 shrink-0', isFirst ? 'text-ink-500' : 'text-danger')} />
                      )}
                      <span className={checked ? 'line-through decoration-2' : ''}>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        );
      })()}
    </PageTransition>
  );
};

export default CareGuidePage;
