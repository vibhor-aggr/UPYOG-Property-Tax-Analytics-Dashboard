import { formatInr, formatNumber } from '../lib/analytics';
import type { CitySummary } from '../types';

type CitySummaryTableProps = {
  citySummaries: CitySummary[];
};

export function CitySummaryTable({ citySummaries }: CitySummaryTableProps) {
  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h2>Tenant Breakdown</h2>
          <p>Operational comparison across the 10 cities</p>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>City</th>
              <th>Registered</th>
              <th>Approved</th>
              <th>Rejected</th>
              <th>Pending</th>
              <th>Collection</th>
            </tr>
          </thead>
          <tbody>
            {citySummaries.map((city) => (
              <tr key={city.tenant}>
                <td>{city.tenant}</td>
                <td>{formatNumber(city.totalRegistered)}</td>
                <td>{formatNumber(city.approved)}</td>
                <td>{formatNumber(city.rejected)}</td>
                <td>{formatNumber(city.pending)}</td>
                <td>{formatInr(city.totalCollection)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

