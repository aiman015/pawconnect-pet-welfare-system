import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardBody, CardHeader } from '../ui';
import { formatCurrency } from '../../utils/formatters';

// Brand greens first, then one warm accent, so charts stay on-palette.
const PIE_COLORS = ['#1F6F5C', '#2D8A72', '#5FB39A', '#9FD3C1', '#E8A94A', '#667A6F', '#C9DDD5', '#22302A'];

// Colours of the original species pie.
const ORIGINAL_PIE_COLORS = ['#1F4D3A', '#2D6A4F', '#E8A94A', '#6FA8DC', '#E36F4F', '#667A6F', '#D64545', '#22302A'];

const shortRs = (v) => (v >= 100000 ? `${Math.round(v / 1000)}k` : v >= 1000 ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : v);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid #D9E2D9',
  fontSize: 12,
  boxShadow: '0 8px 24px -12px rgba(0,0,0,0.25)',
};

const Empty = ({ text }) => (
  <div className="flex h-full items-center justify-center text-sm text-ink-500">{text}</div>
);

const AdminOverviewCharts = ({ charts = {} }) => {
  const donations = charts.donationsByMonth || [];
  const species = charts.petsBySpecies || [];
  const stages = charts.rescuesByStatus || [];
  const roles = [...(charts.usersByRole || [])].sort((a, b) => b.count - a.count);
  const totalPets = species.reduce((s, p) => s + p.count, 0);
  const maxStage = Math.max(1, ...stages.map((s) => s.count));
  const maxRole = Math.max(1, ...roles.map((r) => r.count));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Donations by month: bars read well even with one month of data */}
      <Card className="min-w-0 border-line">
        <CardHeader>
          <h2 className="font-display text-lg font-bold text-ink-900">Donations by Month</h2>
          <span className="text-xs font-bold text-ink-500">
            {formatCurrency(donations.reduce((s, d) => s + (d.total || 0), 0))}
          </span>
        </CardHeader>
        <CardBody className="h-72">
          {donations.length === 0 ? (
            <Empty text="No donations yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={donations} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="donBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2D8A72" />
                    <stop offset="100%" stopColor="#1F6F5C" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3EAE4" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={shortRs} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatCurrency(v), 'Raised']} cursor={{ fill: 'rgba(31,111,92,0.06)' }} />
                <Bar dataKey="total" fill="url(#donBar)" radius={[10, 10, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>

      {/* Pets by species: pie with labels (the original design) */}
      <Card className="min-w-0 border-line">
        <CardHeader>
          <h2 className="font-display text-lg font-bold text-ink-900">Pets by Species</h2>
          <span className="text-xs font-bold text-ink-500">{plural(totalPets, 'pet')}</span>
        </CardHeader>
        <CardBody className="h-72">
          {species.length === 0 ? (
            <Empty text="No pets registered yet." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={species}
                  dataKey="count"
                  nameKey="species"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ species: name, count }) => `${name} (${count})`}
                >
                  {species.map((entry, index) => (
                    <Cell key={entry.species || index} fill={ORIGINAL_PIE_COLORS[index % ORIGINAL_PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>

      {/* Rescue pipeline: one row per stage, empty stages show only a grey track */}
      <Card className="min-w-0 border-line">
        <CardHeader>
          <h2 className="font-display text-lg font-bold text-ink-900">Rescue Pipeline</h2>
          <span className="text-xs font-bold text-ink-500">{plural(stages.reduce((s, x) => s + x.count, 0), 'case')}</span>
        </CardHeader>
        <CardBody className="space-y-3">
          {stages.map((stage, idx) => (
            <div key={stage.stage || stage.label}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-bold capitalize text-ink-900">
                  <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-50 text-[10px] font-extrabold text-brand-700">
                    {idx + 1}
                  </span>
                  {stage.label}
                </span>
                <span className={stage.count ? 'font-extrabold text-brand-700' : 'text-ink-500'}>{plural(stage.count, 'case')}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-surface-2">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-brand-700 to-brand-400"
                  initial={{ width: 0 }}
                  animate={{ width: `${(stage.count / maxStage) * 100}%` }}
                  transition={{ duration: 0.7, delay: idx * 0.05 }}
                />
              </div>
            </div>
          ))}
        </CardBody>
      </Card>

      {/* Users by role */}
      <Card className="min-w-0 border-line">
        <CardHeader>
          <h2 className="font-display text-lg font-bold text-ink-900">Users by Role</h2>
          <span className="text-xs font-bold text-ink-500">{plural(roles.reduce((s, r) => s + r.count, 0), 'user')}</span>
        </CardHeader>
        <CardBody className="space-y-3">
          {roles.length === 0 ? (
            <Empty text="No users yet." />
          ) : (
            roles.map((r, idx) => (
              <div key={r.role} className="flex items-center gap-3">
                <span className="w-20 shrink-0 text-xs font-bold capitalize text-ink-900">{r.role}</span>
                <div className="h-6 flex-1 overflow-hidden rounded-lg bg-surface-2">
                  <motion.div
                    className="flex h-full items-center justify-end rounded-lg pr-2 text-[11px] font-extrabold text-white"
                    style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(8, (r.count / maxRole) * 100)}%` }}
                    transition={{ duration: 0.7, delay: idx * 0.05 }}
                  >
                    {r.count}
                  </motion.div>
                </div>
              </div>
            ))
          )}
        </CardBody>
      </Card>
    </div>
  );
};

export default AdminOverviewCharts;
