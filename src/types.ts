export type PropertyStatus = 'Approved' | 'Rejected' | 'Pending' | string;

export interface PropertyRecord {
  property_id: string;
  tenant: string;
  owner_name: string;
  property_type: string;
  ward: string;
  area_sqft: number;
  status: PropertyStatus;
  annual_tax_inr: number;
  collection_inr: number;
  registration_date: string;
  floor_count: number;
  address: string;
}

export interface KpiSet {
  totalRegistered: number;
  totalApproved: number;
  totalRejected: number;
  totalCollection: number;
}

export interface CitySummary {
  tenant: string;
  totalRegistered: number;
  approved: number;
  rejected: number;
  pending: number;
  totalCollection: number;
  totalTaxDemand: number;
  approvalRate: number;
  averageCollection: number;
  averageAreaSqft: number;
}

export interface DatasetSummary {
  totalRecords: number;
  totalCollection: number;
  totalTaxDemand: number;
  cities: CitySummary[];
  highestCollectionCity: CitySummary;
  mostPendingCity: CitySummary;
}

export interface ApiPropertiesResponse {
  source: string;
  count: number;
  data: PropertyRecord[];
}

export interface ChatResponse {
  answer: string;
  source: string;
  dataSource: string;
}

