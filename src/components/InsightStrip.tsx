import { formatInr, formatNumber } from '../lib/analytics';
import type { DatasetSummary } from '../types';

type InsightStripProps = {
  summary: DatasetSummary;
};

export function InsightStrip({ summary }: InsightStripProps) {
  return (
    <section className="insight-strip">
      <div>
        <span className="insight-label">Highest collection</span>
        <strong>
          {summary.highestCollectionCity.tenant} · {formatInr(summary.highestCollectionCity.totalCollection)}
        </strong>
      </div>
      <div>
        <span className="insight-label">Most pending</span>
        <strong>
          {summary.mostPendingCity.tenant} · {formatNumber(summary.mostPendingCity.pending)}
        </strong>
      </div>
      <div>
        <span className="insight-label">Total demand</span>
        <strong>{formatInr(summary.totalTaxDemand)}</strong>
      </div>
    </section>
  );
}

