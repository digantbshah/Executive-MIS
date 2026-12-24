export type BusinessUnit =
  | 'Cloud Platform'
  | 'Enterprise Licenses'
  | 'Managed Services'
  | 'Strategic Advisory';

export type Region = 'North America' | 'EMEA' | 'APAC' | 'LATAM';

export type ReportId =
  | 'executive'
  | 'revenue'
  | 'cost'
  | 'pnl'
  | 'variance'
  | 'unit-economics'
  | 'archive';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';
export type DisplayScale = 'L' | 'CR' | 'EXACT';

export interface RevenueBreakdown {
  newLogo: number;
  expansion: number;
  renewal: number;
  churn: number; // stored as negative number
}

export interface CostBreakdown {
  // COGS
  hostingCloud: number;
  deliveryPayroll: number;
  thirdPartyLicensing: number;
  customerSupport: number;
  // OpEx
  engineeringRd: number;
  salesMarketing: number;
  generalAdmin: number;
  facilitiesIt: number;
  // Below EBITDA
  depreciationAmort: number;
}

export interface WeeklySegmentRow {
  weekId: string; // e.g. 'W52'
  weekIndex: number; // 1..12
  dateRange: string; // e.g. 'Dec 21 – Dec 27, 2026'
  shortDate: string; // e.g. 'Dec 27'
  quarterLabel: string; // e.g. 'FY26 Q4'
  businessUnit: BusinessUnit;
  region: Region;
  // Actuals (INR)
  revenue: number;
  budgetRevenue: number;
  forecastRevenue: number;
  revenueMix: RevenueBreakdown;
  costs: CostBreakdown;
  budgetCosts: CostBreakdown;
  forecastCosts: CostBreakdown;
  // Operational drivers for unit economics
  headcount: number;
  activeAccounts: number;
  newCustomers: number;
  cacSpend: number;
  pipelineValue: number;
  targetMarginPct: number;
}

export interface ComputedFinancials {
  revenue: number;
  budgetRevenue: number;
  forecastRevenue: number;
  revenueMix: RevenueBreakdown;
  costs: CostBreakdown;
  budgetCosts: CostBreakdown;
  forecastCosts: CostBreakdown;
  totalCogs: number;
  budgetTotalCogs: number;
  grossProfit: number;
  budgetGrossProfit: number;
  grossMarginPct: number;
  budgetGrossMarginPct: number;
  totalOpex: number;
  budgetTotalOpex: number;
  totalCost: number;
  budgetTotalCost: number;
  ebitda: number;
  budgetEbitda: number;
  forecastEbitda: number;
  ebitdaMarginPct: number;
  budgetEbitdaMarginPct: number;
  ebit: number;
  budgetEbit: number;
  headcount: number;
  activeAccounts: number;
  newCustomers: number;
  cacSpend: number;
  pipelineValue: number;
}

export interface ExecutiveNote {
  weekId: string;
  headline: string;
  revenueHighlight: string;
  costHighlight: string;
  actionItems: ActionItem[];
  updatedAt: string;
}

export interface ActionItem {
  id: string;
  title: string;
  owner: string;
  dueDate: string;
  status: 'Open' | 'In Progress' | 'Closed';
  impactInr: number;
}

export interface VarianceAnnotation {
  key: string; // e.g. "W52|Cloud Platform|salesMarketing"
  note: string;
  owner: string;
  updatedAt: string;
}

export interface DrillDownTarget {
  type: 'bu' | 'region' | 'costLine' | 'revenueLine';
  label: string;
  subtitle: string;
}
