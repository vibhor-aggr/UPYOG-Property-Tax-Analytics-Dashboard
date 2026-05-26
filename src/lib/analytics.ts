import type { CitySummary, DatasetSummary, KpiSet, PropertyRecord } from '../types';

export const ALL_TENANTS = 'All Cities';

export const CITY_ORDER = [
  'Delhi',
  'Mumbai',
  'Pune',
  'Bengaluru',
  'Chennai',
  'Hyderabad',
  'Ahmedabad',
  'Kolkata',
  'Jaipur',
  'Lucknow'
];

const STATUS_ORDER = ['Approved', 'Rejected', 'Pending'];

export function orderedTenants(records: PropertyRecord[]): string[] {
  const available = new Set(records.map((record) => record.tenant));
  const knownCities = CITY_ORDER.filter((city) => available.has(city));
  const extraCities = [...available].filter((city) => !CITY_ORDER.includes(city)).sort();
  return [ALL_TENANTS, ...knownCities, ...extraCities];
}

export function filterByTenant(records: PropertyRecord[], tenant: string): PropertyRecord[] {
  if (!tenant || tenant === ALL_TENANTS) {
    return records;
  }
  return records.filter((record) => record.tenant === tenant);
}

export function calculateKpis(records: PropertyRecord[]): KpiSet {
  return records.reduce<KpiSet>(
    (acc, record) => {
      acc.totalRegistered += 1;
      if (record.status === 'Approved') {
        acc.totalApproved += 1;
      }
      if (record.status === 'Rejected') {
        acc.totalRejected += 1;
      }
      acc.totalCollection += Number(record.collection_inr) || 0;
      return acc;
    },
    {
      totalRegistered: 0,
      totalApproved: 0,
      totalRejected: 0,
      totalCollection: 0
    }
  );
}

export function buildCitySummaries(records: PropertyRecord[]): CitySummary[] {
  const tenants = orderedTenants(records).filter((tenant) => tenant !== ALL_TENANTS);

  return tenants.map((tenant) => {
    const tenantRecords = records.filter((record) => record.tenant === tenant);
    const approved = tenantRecords.filter((record) => record.status === 'Approved').length;
    const rejected = tenantRecords.filter((record) => record.status === 'Rejected').length;
    const pending = tenantRecords.filter((record) => record.status === 'Pending').length;
    const totalCollection = sumField(tenantRecords, 'collection_inr');
    const totalTaxDemand = sumField(tenantRecords, 'annual_tax_inr');
    const averageCollection = tenantRecords.length > 0 ? totalCollection / tenantRecords.length : 0;
    const averageAreaSqft =
      tenantRecords.length > 0 ? sumField(tenantRecords, 'area_sqft') / tenantRecords.length : 0;

    return {
      tenant,
      totalRegistered: tenantRecords.length,
      approved,
      rejected,
      pending,
      totalCollection,
      totalTaxDemand,
      approvalRate: tenantRecords.length > 0 ? (approved / tenantRecords.length) * 100 : 0,
      averageCollection,
      averageAreaSqft
    };
  });
}

export function buildDatasetSummary(records: PropertyRecord[]): DatasetSummary {
  const cities = buildCitySummaries(records);
  const fallbackCity = cities[0] ?? {
    tenant: 'No Data',
    totalRegistered: 0,
    approved: 0,
    rejected: 0,
    pending: 0,
    totalCollection: 0,
    totalTaxDemand: 0,
    approvalRate: 0,
    averageCollection: 0,
    averageAreaSqft: 0
  };

  return {
    totalRecords: records.length,
    totalCollection: sumField(records, 'collection_inr'),
    totalTaxDemand: sumField(records, 'annual_tax_inr'),
    cities,
    highestCollectionCity: maxBy(cities, (city) => city.totalCollection) ?? fallbackCity,
    mostPendingCity: maxBy(cities, (city) => city.pending) ?? fallbackCity
  };
}

export function createAiContext(summary: DatasetSummary): string {
  const compactCities = summary.cities.map((city) => ({
    tenant: city.tenant,
    registrations: city.totalRegistered,
    approved: city.approved,
    rejected: city.rejected,
    pending: city.pending,
    approvalRatePercent: Number(city.approvalRate.toFixed(2)),
    totalCollectionInr: Number(city.totalCollection.toFixed(2)),
    totalTaxDemandInr: Number(city.totalTaxDemand.toFixed(2))
  }));

  return JSON.stringify(
    {
      totalRecords: summary.totalRecords,
      totalCollectionInr: Number(summary.totalCollection.toFixed(2)),
      totalTaxDemandInr: Number(summary.totalTaxDemand.toFixed(2)),
      highestCollectionCity: summary.highestCollectionCity.tenant,
      mostPendingCity: summary.mostPendingCity.tenant,
      cities: compactCities
    },
    null,
    2
  );
}

export function answerQuestionLocally(question: string, summary: DatasetSummary): string {
  const normalized = question.toLowerCase();
  const cities = findMentionedCities(normalized, summary.cities);
  const status = findMentionedStatus(normalized);

  if (containsAny(normalized, ['highest total collection', 'highest collection', 'top collector'])) {
    const city = summary.highestCollectionCity;
    return `${city.tenant} has the highest total collection at ${formatInr(city.totalCollection)}.`;
  }

  if (containsAny(normalized, ['most pending', 'highest pending', 'maximum pending'])) {
    const city = summary.mostPendingCity;
    return `${city.tenant} has the most pending properties with ${city.pending.toLocaleString('en-IN')} pending records.`;
  }

  if (cities.length >= 2 && containsAny(normalized, ['compare', 'difference', 'between'])) {
    const [first, second] = cities;
    const delta = first.totalRegistered - second.totalRegistered;
    const leader = delta === 0 ? 'Both cities' : delta > 0 ? first.tenant : second.tenant;
    const difference = Math.abs(delta).toLocaleString('en-IN');
    return `${first.tenant} has ${first.totalRegistered.toLocaleString('en-IN')} registrations and ${second.tenant} has ${second.totalRegistered.toLocaleString('en-IN')}. ${leader} ${delta === 0 ? 'have the same number of registrations' : `leads by ${difference} registrations`}.`;
  }

  if (cities.length > 0 && containsAny(normalized, ['percentage', 'percent', 'rate'])) {
    const city = cities[0];
    if (status === 'Approved') {
      return `${city.tenant}'s approval percentage is ${city.approvalRate.toFixed(1)}% (${city.approved.toLocaleString('en-IN')} approved out of ${city.totalRegistered.toLocaleString('en-IN')} properties).`;
    }
    if (status === 'Rejected') {
      const rejectedRate = city.totalRegistered > 0 ? (city.rejected / city.totalRegistered) * 100 : 0;
      return `${city.tenant}'s rejection percentage is ${rejectedRate.toFixed(1)}% (${city.rejected.toLocaleString('en-IN')} rejected out of ${city.totalRegistered.toLocaleString('en-IN')} properties).`;
    }
    if (status === 'Pending') {
      const pendingRate = city.totalRegistered > 0 ? (city.pending / city.totalRegistered) * 100 : 0;
      return `${city.tenant}'s pending percentage is ${pendingRate.toFixed(1)}% (${city.pending.toLocaleString('en-IN')} pending out of ${city.totalRegistered.toLocaleString('en-IN')} properties).`;
    }
  }

  if (cities.length > 0 && status) {
    const city = cities[0];
    const count = status === 'Approved' ? city.approved : status === 'Rejected' ? city.rejected : city.pending;
    return `${city.tenant} has ${count.toLocaleString('en-IN')} ${status.toLowerCase()} properties.`;
  }

  if (cities.length > 0 && containsAny(normalized, ['collection', 'collected', 'revenue'])) {
    const city = cities[0];
    return `${city.tenant}'s total collection is ${formatInr(city.totalCollection)}.`;
  }

  if (cities.length > 0 && containsAny(normalized, ['registration', 'registered', 'properties'])) {
    const city = cities[0];
    return `${city.tenant} has ${city.totalRegistered.toLocaleString('en-IN')} registered properties in the dataset.`;
  }

  return `The dataset contains ${summary.totalRecords.toLocaleString('en-IN')} properties across ${summary.cities.length} cities, with total collection of ${formatInr(summary.totalCollection)}. ${summary.highestCollectionCity.tenant} leads collections, and ${summary.mostPendingCity.tenant} has the most pending records.`;
}

export function formatInr(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN').format(Math.round(value));
}

function sumField(records: PropertyRecord[], field: 'area_sqft' | 'collection_inr' | 'annual_tax_inr'): number {
  return records.reduce((sum, record) => sum + (Number(record[field]) || 0), 0);
}

function maxBy<T>(items: T[], score: (item: T) => number): T | undefined {
  return items.reduce<T | undefined>((best, item) => {
    if (!best || score(item) > score(best)) {
      return item;
    }
    return best;
  }, undefined);
}

function findMentionedCities(normalizedQuestion: string, cities: CitySummary[]): CitySummary[] {
  return cities.filter((city) => normalizedQuestion.includes(city.tenant.toLowerCase()));
}

function findMentionedStatus(normalizedQuestion: string): 'Approved' | 'Rejected' | 'Pending' | undefined {
  return STATUS_ORDER.find((status) => normalizedQuestion.includes(status.toLowerCase())) as
    | 'Approved'
    | 'Rejected'
    | 'Pending'
    | undefined;
}

function containsAny(value: string, terms: string[]): boolean {
  return terms.some((term) => value.includes(term));
}

