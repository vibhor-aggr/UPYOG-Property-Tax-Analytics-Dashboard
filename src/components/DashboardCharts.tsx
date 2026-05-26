import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { formatInr } from '../lib/analytics';
import type { CitySummary } from '../types';

type DashboardChartsProps = {
  citySummaries: CitySummary[];
};

export function DashboardCharts({ citySummaries }: DashboardChartsProps) {
  return (
    <section className="content-grid">
      <div className="panel panel-large">
        <div className="panel-heading">
          <div>
            <h2>Total Collection by City</h2>
            <p>All tenants compared side by side</p>
          </div>
        </div>
        <div className="chart-frame">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={citySummaries} margin={{ top: 12, right: 20, left: 12, bottom: 52 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="tenant" angle={-35} textAnchor="end" interval={0} height={72} tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(value) => `₹${Math.round(Number(value) / 1000)}k`} tick={{ fontSize: 12 }} />
              <Tooltip content={<CollectionTooltip />} />
              <Bar dataKey="totalCollection" name="Collection" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>Status Mix</h2>
            <p>Approved, rejected, and pending records</p>
          </div>
        </div>
        <div className="chart-frame compact">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={citySummaries} margin={{ top: 12, right: 12, left: 0, bottom: 52 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="tenant" angle={-35} textAnchor="end" interval={0} height={72} tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="approved" name="Approved" fill="#059669" radius={[4, 4, 0, 0]} />
              <Bar dataKey="rejected" name="Rejected" fill="#dc2626" radius={[4, 4, 0, 0]} />
              <Bar dataKey="pending" name="Pending" fill="#d97706" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}

function CollectionTooltip({
  active,
  payload,
  label
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>
      <span>{formatInr(payload[0].value)}</span>
    </div>
  );
}

