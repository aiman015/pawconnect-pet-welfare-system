import { useState } from 'react';
import {
  Bell,
  CalendarCheck,
  HeartHandshake,
  Moon,
  PawPrint,
  Plus,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  Avatar,
  AvatarStack,
  Badge,
  Button,
  Card,
  CommandPalette,
  DropdownMenu,
  EmptyState,
  Input,
  Modal,
  Pagination,
  ProgressBar,
  Select,
  SkeletonCard,
  StatCard,
  Stepper,
  Switch,
  Tabs,
  Textarea,
  Tooltip,
} from '../components/ui';
import { useTheme } from '../context/ThemeContext';

const DesignSystemPage = () => {
  const { isDark, toggleTheme } = useTheme();
  const [tab, setTab] = useState('buttons');
  const [modalOpen, setModalOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [switchOn, setSwitchOn] = useState(true);
  const [page, setPage] = useState(2);
  const [step, setStep] = useState(1);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="brand" dot>
            Dev Preview · Phase 2 Design System
          </Badge>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink-900">
            PawConnect UI Kit & Tokens
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Deep Emerald (#1F6F5C), Golden Ochre (#E3B866), Soft Coral (#F08A6C), and Warm Ivory (#FBF9F4) with full Dark Mode support.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => setPaletteOpen(true)}
            leftIcon={<Search className="h-4 w-4" />}
          >
            Cmd + K Palette
          </Button>
          <Button
            variant="primary"
            onClick={toggleTheme}
            leftIcon={isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          >
            {isDark ? 'Light Mode' : 'Dark Mode'}
          </Button>
        </div>
      </div>

      {/* Swatches */}
      <Card className="mb-6">
        <h2 className="mb-4 font-display text-xl font-bold text-ink-900">
          Palette Swatches
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {[
            ['Brand 500', 'bg-brand-500 text-white'],
            ['Brand 700', 'bg-brand-700 text-white'],
            ['Brand 900', 'bg-brand-900 text-white'],
            ['Accent 500', 'bg-accent-500 text-ink-900'],
            ['Warmth 500', 'bg-warmth-500 text-white'],
            ['Ivory', 'bg-ivory text-ink-900 border border-line'],
            ['Surface 2', 'bg-surface-2 text-ink-900 border border-line'],
            ['Success', 'bg-success text-white'],
          ].map(([name, cls]) => (
            <div key={name} className={`rounded-2xl p-4 text-xs font-bold shadow-soft-xs ${cls}`}>
              {name}
            </div>
          ))}
        </div>
      </Card>

      {/* Stat Cards & Sparklines */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Pets"
          value={142}
          icon={PawPrint}
          trend={14}
          trendLabel="vs last month"
          sparklineData={[18, 22, 19, 28, 35, 32, 44]}
          tone="brand"
        />
        <StatCard
          label="Care Completion"
          value={94}
          suffix="%"
          icon={CalendarCheck}
          trend={6}
          trendLabel="Weekly average"
          sparklineData={[78, 82, 80, 88, 91, 93, 94]}
          tone="success"
        />
        <StatCard
          label="Urgent Rescues"
          value={7}
          icon={Bell}
          trend={-18}
          trendLabel="Response time down"
          sparklineData={[14, 12, 11, 9, 10, 8, 7]}
          tone="warmth"
        />
        <StatCard
          label="Total Sponsored"
          value={185000}
          prefix="Rs. "
          icon={HeartHandshake}
          trend={24}
          trendLabel="Campaigns funded"
          sparklineData={[40, 58, 72, 95, 110, 145, 185]}
          tone="accent"
        />
      </div>

      {/* Interactive Tabs */}
      <Tabs
        variant="underline"
        activeTab={tab}
        onChange={setTab}
        className="mb-6"
        tabs={[
          { id: 'buttons', label: 'Buttons & Badges', icon: Sparkles },
          { id: 'forms', label: 'Forms & Stepper', icon: Plus },
          { id: 'empty', label: 'SVG Illustrations & Skeleton', icon: PawPrint },
        ]}
      />

      {tab === 'buttons' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h3 className="mb-4 font-display text-lg font-bold">Buttons & Menus</h3>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="accent">Accent</Button>
              <Button variant="warmth">Warmth</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
              <Button loading>Saving</Button>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Button size="sm" onClick={() => setModalOpen(true)}>
                Open Spring Modal
              </Button>
              <DropdownMenu
                trigger={<Button variant="outline" size="sm">Open Dropdown</Button>}
                items={[
                  { label: 'View Pet ID', icon: PawPrint },
                  { label: 'Schedule Task', icon: CalendarCheck },
                  { divider: true },
                  { label: 'Archive Pet', danger: true },
                ]}
              />
              <Tooltip content="Verified Community Helper">
                <span className="cursor-help text-xs font-bold text-brand-600 underline">
                  Hover Tooltip
                </span>
              </Tooltip>
            </div>
          </Card>

          <Card>
            <h3 className="mb-4 font-display text-lg font-bold">Badges, Avatars & Progress</h3>
            <div className="flex flex-wrap gap-2">
              <Badge variant="brand" dot>Brand</Badge>
              <Badge variant="accent" dot>Accent</Badge>
              <Badge variant="warmth" dot>Warmth</Badge>
              <Badge variant="success" dot>Success</Badge>
              <Badge variant="warning" dot>Warning</Badge>
              <Badge variant="danger" dot>Danger</Badge>
              <Badge variant="info" dot>Info</Badge>
            </div>
            <div className="mt-5 flex items-center gap-4">
              <Avatar name="Aiman Farooq" status="online" />
              <Avatar name="Rohab Israr" size="lg" status="busy" />
              <AvatarStack
                items={[
                  { name: 'Aiman Farooq' },
                  { name: 'Dr Sana Malik' },
                  { name: 'Hamza Siddiqui' },
                  { name: 'Zainab Raza' },
                  { name: 'Admin' },
                ]}
                max={3}
              />
            </div>
            <div className="mt-5 space-y-3">
              <ProgressBar value={72} label="Monthly Care Streak" variant="brand" />
              <ProgressBar value={45} label="Surgery Campaign" variant="accent" />
            </div>
          </Card>
        </div>
      )}

      {tab === 'forms' && (
        <Card>
          <div className="mb-6">
            <Stepper
              currentStep={step}
              steps={[
                { label: 'Animal Details', description: 'Species & condition' },
                { label: 'Pin Location', description: 'Drop map marker' },
                { label: 'Dispatch', description: 'Notify rescuers' },
              ]}
            />
            <div className="mt-4 flex justify-center gap-2">
              <Button size="xs" variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))}>
                Prev Step
              </Button>
              <Button size="xs" onClick={() => setStep((s) => Math.min(2, s + 1))}>
                Next Step
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Pet Name" placeholder="e.g. Milo" required />
            <Select
              label="Species"
              options={[
                { value: 'dog', label: 'Dog' },
                { value: 'cat', label: 'Cat' },
                { value: 'bird', label: 'Bird' },
              ]}
            />
            <div className="sm:col-span-2">
              <Textarea label="Care Notes" placeholder="Dietary notes or medications..." maxLength={200} value="" onChange={() => {}} />
            </div>
            <Switch
              checked={switchOn}
              onChange={setSwitchOn}
              label="Smart Reminder Alerts"
              description="Notify 1 hour before scheduled medication"
            />
            <div className="flex items-center justify-end">
              <Pagination currentPage={page} totalPages={5} onPageChange={setPage} />
            </div>
          </div>
        </Card>
      )}

      {tab === 'empty' && (
        <div className="grid gap-6 md:grid-cols-2">
          <EmptyState
            illustration="pets"
            title="No pet profiles yet"
            description="Create a digital pet passport with vaccinations, allergies, and printable QR ID."
            actionLabel="Add First Pet"
            onAction={() => {}}
          />
          <EmptyState
            illustration="rescues"
            title="All clear in your area"
            description="No active distress cases nearby right now."
          />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Spring Modal & Mobile Drawer"
        subtitle="Automatically adapts to bottom-sheet layout on small viewports"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Close</Button>
            <Button onClick={() => setModalOpen(false)}>Got It</Button>
          </>
        }
      >
        <p className="text-sm text-ink-700">
          Modals use Framer Motion spring physics and respect OS prefers-reduced-motion settings.
        </p>
      </Modal>

      <CommandPalette isOpen={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
};

export default DesignSystemPage;

