import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Card, CardBody, CardHeader } from '../ui';

const PIE_COLORS = [
  '#1F4D3A',
  '#2D6A4F',
  '#E8A94A',
  '#6FA8DC',
  '#E36F4F',
  '#667A6F',
  '#D64545',
  '#22302A',
];

const AdminOverviewCharts = ({ charts = {} }) => {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Line Chart: Donations Over Time */}
      <Card className="border-line">
        <CardHeader>
          <h2 className="font-display text-lg font-bold text-ink-900">
            Donations Over Time (PKR)
          </h2>
        </CardHeader>
        <CardBody className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={charts.donationsByMonth || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D9E2D9" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="total"
                stroke="#1F4D3A"
                strokeWidth={3}
                dot={{ r: 5, fill: '#1F4D3A' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardBody>
      </Card>

      {/* Pie Chart: Pets by Species */}
      <Card className="border-line">
        <CardHeader>
          <h2 className="font-display text-lg font-bold text-ink-900">
            Pets by Species
          </h2>
        </CardHeader>
        <CardBody className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={charts.petsBySpecies || []}
                dataKey="count"
                nameKey="species"
                cx="50%"
                cy="50%"
                outerRadius={90}
                label={({ species, count }) => `${species} (${count})`}
              >
                {(charts.petsBySpecies || []).map((entry, index) => (
                  <Cell
                    key={entry.species || index}
                    fill={PIE_COLORS[index % PIE_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </CardBody>
      </Card>

      {/* Bar Chart: Rescue Cases by Status */}
      <Card className="border-line">
        <CardHeader>
          <h2 className="font-display text-lg font-bold text-ink-900">
            Rescue Cases by Status
          </h2>
        </CardHeader>
        <CardBody className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.rescuesByStatus || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D9E2D9" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10 }}
                interval={0}
                angle={-15}
                textAnchor="end"
                height={55}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#2D6A4F" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardBody>
      </Card>

      {/* Funnel of Rescue Pipeline + Users by Role */}
      <Card className="border-line">
        <CardHeader>
          <h2 className="font-display text-lg font-bold text-ink-900">
            Rescue Pipeline Funnel &amp; Role Breakdown
          </h2>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="space-y-2">
            {(charts.rescuesByStatus || []).map((stage, idx) => {
              const maxCount = Math.max(
                1,
                ...(charts.rescuesByStatus || []).map((s) => s.count)
              );
              const widthPct = Math.max(
                12,
                Math.round((stage.count / maxCount) * 100)
              );
              return (
                <div key={stage.stage} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="capitalize text-ink-900">
                      {idx + 1}. {stage.label}
                    </span>
                    <span className="text-brand-500">
                      {stage.count} cases
                    </span>
                  </div>
                  <div className="flex justify-center">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className="h-2.5 rounded-full bg-gradient-to-r from-brand-500 text-accent-500 transition-all"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-line pt-3">
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink-700">
              Users by Role
            </p>
            <div className="flex flex-wrap gap-2">
              {(charts.usersByRole || []).map((r) => (
                <Badge key={r.role} variant="subtle" className="capitalize">
                  {r.role}: {r.count}
                </Badge>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default AdminOverviewCharts;
