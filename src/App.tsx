import { useEffect, useMemo, useState } from 'react';
import { AssistantPanel } from './components/AssistantPanel';
import { CitySummaryTable } from './components/CitySummaryTable';
import { DashboardCharts } from './components/DashboardCharts';
import { InsightStrip } from './components/InsightStrip';
import { KpiCard } from './components/KpiCard';
import { loadProperties } from './lib/api';
import {
  ALL_TENANTS,
  buildCitySummaries,
  buildDatasetSummary,
  calculateKpis,
  filterByTenant,
  formatInr,
  formatNumber,
  orderedTenants
} from './lib/analytics';
import type { PropertyRecord } from './types';

export function App() {
  const [records, setRecords] = useState<PropertyRecord[]>([]);
  const [dataSource, setDataSource] = useState('loading');
  const [selectedTenant, setSelectedTenant] = useState(ALL_TENANTS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    loadProperties()
      .then(({ records: loadedRecords, source }) => {
        if (isMounted) {
          setRecords(loadedRecords);
          setDataSource(source);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const tenantOptions = useMemo(() => orderedTenants(records), [records]);
  const filteredRecords = useMemo(() => filterByTenant(records, selectedTenant), [records, selectedTenant]);
  const kpis = useMemo(() => calculateKpis(filteredRecords), [filteredRecords]);
  const citySummaries = useMemo(() => buildCitySummaries(records), [records]);
  const summary = useMemo(() => buildDatasetSummary(records), [records]);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">UPYOG multi-tenant platform</p>
          <h1>Property Tax Analytics</h1>
        </div>
        <div className="tenant-control">
          <label htmlFor="tenant">Tenant</label>
          <select id="tenant" value={selectedTenant} onChange={(event) => setSelectedTenant(event.target.value)}>
            {tenantOptions.map((tenant) => (
              <option key={tenant} value={tenant}>
                {tenant}
              </option>
            ))}
          </select>
        </div>
      </header>

      <section className="status-strip" aria-live="polite">
        <span>{isLoading ? 'Loading records' : `${formatNumber(records.length)} records loaded`}</span>
        <span>Source: {dataSource}</span>
        <span>Active view: {selectedTenant}</span>
      </section>

      <section className="kpi-grid" aria-label="Key performance indicators">
        <KpiCard label="Total Properties Registered" value={formatNumber(kpis.totalRegistered)} tone="blue" />
        <KpiCard label="Total Properties Approved" value={formatNumber(kpis.totalApproved)} tone="green" />
        <KpiCard label="Total Properties Rejected" value={formatNumber(kpis.totalRejected)} tone="red" />
        <KpiCard label="Total Collection" value={formatInr(kpis.totalCollection)} tone="amber" />
      </section>

      <DashboardCharts citySummaries={citySummaries} />

      <section className="content-grid lower">
        <CitySummaryTable citySummaries={citySummaries} />
        <AssistantPanel records={records} dataSource={dataSource} />
      </section>

      <InsightStrip summary={summary} />
    </main>
  );
}
