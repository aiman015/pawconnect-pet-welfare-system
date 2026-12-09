import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckSquare,
  ChevronDown,
  RotateCcw,
  Search,
  ShieldAlert,
  Square,
  Stethoscope,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import api from '../api/axios';
import PageBanner from '../components/layout/PageBanner';
import { IMAGES } from '../constants/images';
import PageTransition from '../components/common/PageTransition';
import SafeImage from '../components/common/SafeImage';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Input,
  ProgressBar,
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

const CareGuidePage = () => {
  const [guides, setGuides] = useState(CARE_GUIDES_STATIC);
  const [selectedSpecies, setSelectedSpecies] = useState('dog');
  const [ageFilter, setAgeFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openTopics, setOpenTopics] = useState({
    foodAndNutrition: true,
    feedingRoutine: true,
  });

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

  const toggleTopicAccordion = (key) => {
    setOpenTopics((prev) => ({ ...prev, [key]: !prev[key] }));
  };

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

  return (
    <PageTransition className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <PageBanner
        image={IMAGES.CARE_GUIDE}
        imagePos="50% 30%"
        badge="Species Handbook"
        title="Pet Care Guide"
        subtitle="Species-tailored nutrition, habitat, grooming, preventive care, and interactive readiness checklists."
        actions={
          <>
        <Link to="/vets">
          <Button
            variant="outline"
            leftIcon={<Stethoscope className="h-4 w-4" />}
          >
            Find a Veterinarian
          </Button>
        </Link>
          </>
        }
      />

      {/* Mandatory Veterinary Disclaimer Banner */}
      <div
        role="note"
        className="flex items-start gap-3.5 rounded-2xl border border-accent-500/60 bg-accent-50 p-4 shadow-soft-sm"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-500/25 text-ink-900">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="text-xs leading-relaxed text-ink-900 sm:text-sm">
          <p className="font-extrabold">Veterinary Disclaimer</p>
          <p className="mt-0.5 text-ink-700">
            This guide does not diagnose illness or replace professional
            veterinary advice. Please contact a veterinarian or emergency clinic
            when necessary.
          </p>
        </div>
      </div>

      {/* Species Image Card Selector */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {GUIDE_SPECIES_META.map((item) => {
          const active = selectedSpecies === item.species;
          return (
            <button
              key={item.species}
              type="button"
              onClick={() => setSelectedSpecies(item.species)}
              className={cn(
                'group overflow-hidden rounded-2xl border p-2.5 text-center transition-all',
                active
                  ? 'border-brand-500 bg-brand-500 text-white shadow-soft'
                  : 'border-line bg-surface text-ink-900 hover:border-brand-500/50 hover:bg-surface-2/60'
              )}
            >
              <SafeImage
                src={item.image}
                alt={item.label}
                wrapperClassName="mb-2 h-20 w-full rounded-xl"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="font-display text-sm font-bold">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Species Overview & Filters */}
      <Card variant="subtle" padding="p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-ink-900">
                {currentGuide?.title}
              </h2>
              <Badge variant="brand" size="sm">
                {currentGuide?.difficulty}
              </Badge>
              {currentGuide?.lifespan && (
                <Badge variant="success" size="sm">
                  Lifespan: {currentGuide.lifespan}
                </Badge>
              )}
            </div>
            <p className="mt-1.5 text-sm text-ink-700">{currentGuide?.overview}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-5 grid gap-3 border-t border-ink-700/10 pt-5 md:grid-cols-12">
          <div className="md:col-span-5">
            <Input
              placeholder="Search nutrition, vaccines, habitat, safety..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="md:col-span-4">
            <Select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              options={CARE_TOPIC_FILTERS}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              value={ageFilter}
              onChange={(e) => setAgeFilter(e.target.value)}
              options={AGE_CATEGORY_FILTERS}
            />
          </div>
        </div>

        {/* Age Profile Highlight when filtered */}
        {ageFilter !== 'all' && currentGuide?.ageProfiles?.[ageFilter] && (
          <div className="mt-4 rounded-2xl border border-success/35 bg-success-50 p-4 text-xs sm:text-sm">
            <p className="font-extrabold text-success-700">
              Life Stage Focus: {currentGuide.ageProfiles[ageFilter].label}
            </p>
            <p className="mt-1 text-ink-900">
              {currentGuide.ageProfiles[ageFilter].focus}
            </p>
          </div>
        )}
      </Card>

      {/* Main Content: Topics Accordion + Checklists */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Topics Column */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink-900">
              <BookOpen className="h-5 w-5 text-brand-500" />
              Care Topics ({filteredTopics.length})
            </h2>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  const allOpen = {};
                  filteredTopics.forEach((t) => {
                    allOpen[t.key] = true;
                  });
                  setOpenTopics(allOpen);
                }}
              >
                Expand All
              </Button>
            </div>
          </div>

          {filteredTopics.length === 0 ? (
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
            filteredTopics.map((topic) => {
              const isOpen =
                Boolean(openTopics[topic.key]) ||
                topicFilter !== 'all' ||
                Boolean(searchQuery.trim());
              const stageTip =
                ageFilter !== 'all' ? topic.ageSpecific?.[ageFilter] : '';

              return (
                <Card key={topic.key} padding="p-0" className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleTopicAccordion(topic.key)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-surface-2/45"
                  >
                    <div>
                      <h3 className="font-display text-lg font-bold text-ink-900">
                        {topic.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-700">
                        {topic.summary}
                      </p>
                    </div>
                    <ChevronDown
                      className={cn(
                        'h-5 w-5 shrink-0 text-ink-700 transition-transform duration-200',
                        isOpen && 'rotate-180 text-brand-500'
                      )}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden border-t border-ink-700/10 bg-surface-2/25"
                      >
                        <div className="space-y-3 px-5 py-4">
                          <ul className="space-y-2 text-sm text-ink-900">
                            {topic.tips.map((tip) => (
                              <li
                                key={tip}
                                className="flex items-start gap-2.5 leading-relaxed"
                              >
                                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                                <span>{tip}</span>
                              </li>
                            ))}
                          </ul>

                          {stageTip && (
                            <div className="rounded-xl border border-success/30 bg-success-50 p-3 text-xs font-bold text-success-700">
                              Age Guidance ({ageFilter}):{' '}
                              <span className="font-semibold text-ink-900">
                                {stageTip}
                              </span>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              );
            })
          )}
        </div>

        {/* Interactive Checklists Column */}
        <div className="space-y-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-ink-900">
              Interactive Checklists
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={resetSpeciesChecklists}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset
            </Button>
          </div>

          {/* First-Time Owner Checklist */}
          <Card>
            <CardHeader>
              <div>
                <Badge variant="success" size="sm" className="mb-1.5">
                  Starter Readiness
                </Badge>
                <h3 className="font-display text-xl font-bold text-ink-900">
                  First-Time Owner Checklist
                </h3>
              </div>
            </CardHeader>
            <CardBody className="space-y-4">
              <ProgressBar
                value={firstTimeDone}
                max={firstTimeList.length || 1}
                label={`${firstTimeDone} of ${firstTimeList.length} ready`}
                variant="success"
              />
              <div className="space-y-2">
                {firstTimeList.map((item, idx) => {
                  const checked = Boolean(
                    checkedItems[`${selectedSpecies}:first:${idx}`]
                  );
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleCheckItem('first', idx)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-xl border p-3 text-left text-xs font-bold transition',
                        checked
                          ? 'border-success/35 bg-success-50/70 text-success-700 line-through'
                          : 'text-ink-700/10 bg-surface-2/40 text-ink-900 hover:bg-surface-2/75'
                      )}
                    >
                      {checked ? (
                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-success-700" />
                      ) : (
                        <Square className="mt-0.5 h-4 w-4 shrink-0 text-ink-700" />
                      )}
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </CardBody>
          </Card>

          {/* Emergency Preparedness Checklist */}
          <Card className="border-danger/20 bg-danger-50/35">
            <CardHeader>
              <div>
                <Badge variant="danger" size="sm" className="mb-1.5">
                  <ShieldAlert className="h-3 w-3" />
                  Urgent Safety
                </Badge>
                <h3 className="font-display text-xl font-bold text-ink-900">
                  Emergency-Preparedness Checklist
                </h3>
              </div>
            </CardHeader>
            <CardBody className="space-y-4">
              <ProgressBar
                value={emergencyDone}
                max={emergencyList.length || 1}
                label={`${emergencyDone} of ${emergencyList.length} packed`}
                variant="brand"
              />
              <div className="space-y-2">
                {emergencyList.map((item, idx) => {
                  const checked = Boolean(
                    checkedItems[`${selectedSpecies}:emergency:${idx}`]
                  );
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleCheckItem('emergency', idx)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-xl border p-3 text-left text-xs font-bold transition',
                        checked
                          ? 'border-success/35 bg-success-50 text-success-700 line-through'
                          : 'text-ink-700/10 bg-ivory text-ink-900 hover:bg-surface-2/70'
                      )}
                    >
                      {checked ? (
                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-success-700" />
                      ) : (
                        <Square className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                      )}
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
};

export default CareGuidePage;

