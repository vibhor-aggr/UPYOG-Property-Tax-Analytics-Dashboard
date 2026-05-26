import properties from '../properties.json';
import { buildDatasetSummary } from '../src/lib/analytics';
import type { PropertyRecord } from '../src/types';

const records = properties as PropertyRecord[];
const summary = buildDatasetSummary(records);

console.log(`Records: ${summary.totalRecords}`);
console.log(`Cities: ${summary.cities.map((city) => city.tenant).join(', ')}`);
console.log(`Highest collection: ${summary.highestCollectionCity.tenant}`);
console.log(`Most pending: ${summary.mostPendingCity.tenant}`);

if (summary.totalRecords !== 1000) {
  throw new Error(`Expected 1000 records, found ${summary.totalRecords}`);
}

if (summary.cities.length !== 10) {
  throw new Error(`Expected 10 cities, found ${summary.cities.length}`);
}

