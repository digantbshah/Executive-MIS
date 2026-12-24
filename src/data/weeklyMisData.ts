import {
  BusinessUnit,
  ComputedFinancials,
  CostBreakdown,
  CurrencyCode,
  DisplayScale,
  ExecutiveNote,
  Region,
  WeeklySegmentRow,
} from '../types/mis';

export const BUSINESS_UNITS: BusinessUnit[] = [
  'Cloud Platform',
  'Enterprise Licenses',
  'Managed Services',
  'Strategic Advisory',
];

export const REGIONS: Region[] = ['North America', 'EMEA', 'APAC', 'LATAM'];

export const CURRENCY_META: Record<
  CurrencyCode,
  {symbol: string; rate: number; label: string}
> = {
  INR: {symbol: '₹', rate: 1, label: 'INR (₹)'},
  USD: {symbol: '$', rate: 1 / 84.5, label: 'USD ($)'},
  EUR: {symbol: '€', rate: 0.92 / 84.5, label: 'EUR (€)'},
  GBP: {symbol: '£', rate: 0.79 / 84.5, label: 'GBP (£)'},
};

export interface CostLineMeta {
  key: keyof CostBreakdown;
  label: string;
  group: 'COGS' | 'OpEx' | 'D&A';
  isVariable: boolean;
}

export const COST_LINES: CostLineMeta[] = [
  {key: 'hostingCloud', label: 'Hosting & Cloud Infra', group: 'COGS', isVariable: true},
  {key: 'deliveryPayroll', label: 'Service Delivery Payroll', group: 'COGS', isVariable: false},
  {key: 'thirdPartyLicensing', label: 'Third-Party Licensing', group: 'COGS', isVariable: true},
  {key: 'customerSupport', label: 'Customer Support', group: 'COGS', isVariable: false},
  {key: 'engineeringRd', label: 'Engineering & R&D', group: 'OpEx', isVariable: false},
  {key: 'salesMarketing', label: 'Sales & Marketing', group: 'OpEx', isVariable: true},
  {key: 'generalAdmin', label: 'General & Admin', group: 'OpEx', isVariable: false},
  {key: 'facilitiesIt', label: 'Facilities & IT', group: 'OpEx', isVariable: false},
  {key: 'depreciationAmort', label: 'Depreciation & Amort.', group: 'D&A', isVariable: false},
];

export interface WeekMeta {
  weekId: string;
  weekIndex: number;
  dateRange: string;
  shortDate: string;
  quarterLabel: string;
  seasonality: number;
  licenseBoost: number;
}

export const WEEKS: WeekMeta[] = [
  {weekId: 'W41', weekIndex: 1, dateRange: 'Oct 5 – Oct 11, 2026', shortDate: 'Oct 11', quarterLabel: 'FY26 Q4', seasonality: 0.92, licenseBoost: 0.90},
  {weekId: 'W42', weekIndex: 2, dateRange: 'Oct 12 – Oct 18, 2026', shortDate: 'Oct 18', quarterLabel: 'FY26 Q4', seasonality: 0.94, licenseBoost: 0.92},
  {weekId: 'W43', weekIndex: 3, dateRange: 'Oct 19 – Oct 25, 2026', shortDate: 'Oct 25', quarterLabel: 'FY26 Q4', seasonality: 0.96, licenseBoost: 0.95},
  {weekId: 'W44', weekIndex: 4, dateRange: 'Oct 26 – Nov 1, 2026', shortDate: 'Nov 1', quarterLabel: 'FY26 Q4', seasonality: 1.01, licenseBoost: 1.04},
  {weekId: 'W45', weekIndex: 5, dateRange: 'Nov 2 – Nov 8, 2026', shortDate: 'Nov 8', quarterLabel: 'FY26 Q4', seasonality: 0.98, licenseBoost: 0.96},
  {weekId: 'W46', weekIndex: 6, dateRange: 'Nov 9 – Nov 15, 2026', shortDate: 'Nov 15', quarterLabel: 'FY26 Q4', seasonality: 1.00, licenseBoost: 1.00},
  {weekId: 'W47', weekIndex: 7, dateRange: 'Nov 16 – Nov 22, 2026', shortDate: 'Nov 22', quarterLabel: 'FY26 Q4', seasonality: 1.03, licenseBoost: 1.05},
  {weekId: 'W48', weekIndex: 8, dateRange: 'Nov 23 – Nov 29, 2026', shortDate: 'Nov 29', quarterLabel: 'FY26 Q4', seasonality: 0.97, licenseBoost: 0.98},
  {weekId: 'W49', weekIndex: 9, dateRange: 'Nov 30 – Dec 6, 2026', shortDate: 'Dec 6', quarterLabel: 'FY26 Q4', seasonality: 1.05, licenseBoost: 1.12},
  {weekId: 'W50', weekIndex: 10, dateRange: 'Dec 7 – Dec 13, 2026', shortDate: 'Dec 13', quarterLabel: 'FY26 Q4', seasonality: 1.08, licenseBoost: 1.18},
  {weekId: 'W51', weekIndex: 11, dateRange: 'Dec 14 – Dec 20, 2026', shortDate: 'Dec 20', quarterLabel: 'FY26 Q4', seasonality: 1.11, licenseBoost: 1.24},
  {weekId: 'W52', weekIndex: 12, dateRange: 'Dec 21 – Dec 27, 2026', shortDate: 'Dec 27', quarterLabel: 'FY26 Q4', seasonality: 1.14, licenseBoost: 1.31},
];

// Deterministic pseudo-random generator for stable, realistic weekly variance
function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const BU_PROFILES: Record<
  BusinessUnit,
  {
    baseRev: number;
    targetMargin: number;
    headcountBase: number;
    accountsBase: number;
    cogsShare: {hosting: number; payroll: number; licensing: number; support: number};
    opexShare: {rd: number; sm: number; ga: number; fit: number; da: number};
    mix: {newLogo: number; expansion: number; renewal: number; churn: number};
  }
> = {
  'Cloud Platform': {
    baseRev: 120000000, // ₹12.00 Cr / wk
    targetMargin: 0.78,
    headcountBase: 280,
    accountsBase: 1120,
    cogsShare: {hosting: 0.105, payroll: 0.032, licensing: 0.038, support: 0.045},
    opexShare: {rd: 0.195, sm: 0.215, ga: 0.072, fit: 0.026, da: 0.034},
    mix: {newLogo: 0.23, expansion: 0.29, renewal: 0.54, churn: -0.06},
  },
  'Enterprise Licenses': {
    baseRev: 83000000, // ₹8.30 Cr / wk
    targetMargin: 0.84,
    headcountBase: 145,
    accountsBase: 340,
    cogsShare: {hosting: 0.028, payroll: 0.025, licensing: 0.062, support: 0.045},
    opexShare: {rd: 0.145, sm: 0.225, ga: 0.078, fit: 0.024, da: 0.038},
    mix: {newLogo: 0.18, expansion: 0.21, renewal: 0.65, churn: -0.04},
  },
  'Managed Services': {
    baseRev: 57500000, // ₹5.75 Cr / wk
    targetMargin: 0.44,
    headcountBase: 310,
    accountsBase: 220,
    cogsShare: {hosting: 0.065, payroll: 0.365, licensing: 0.055, support: 0.075},
    opexShare: {rd: 0.055, sm: 0.115, ga: 0.075, fit: 0.035, da: 0.022},
    mix: {newLogo: 0.14, expansion: 0.19, renewal: 0.72, churn: -0.05},
  },
  'Strategic Advisory': {
    baseRev: 34800000, // ₹3.48 Cr / wk
    targetMargin: 0.52,
    headcountBase: 118,
    accountsBase: 95,
    cogsShare: {hosting: 0.015, payroll: 0.385, licensing: 0.025, support: 0.055},
    opexShare: {rd: 0.045, sm: 0.145, ga: 0.088, fit: 0.032, da: 0.018},
    mix: {newLogo: 0.34, expansion: 0.26, renewal: 0.43, churn: -0.03},
  },
};

const REGION_WEIGHTS: Record<Region, {weight: number; costFactor: number; growthBias: number}> = {
  'North America': {weight: 0.46, costFactor: 1.03, growthBias: 1.02},
  EMEA: {weight: 0.28, costFactor: 0.99, growthBias: 0.99},
  APAC: {weight: 0.18, costFactor: 0.92, growthBias: 1.05},
  LATAM: {weight: 0.08, costFactor: 0.89, growthBias: 0.97},
};

function round100(val: number): number {
  return Math.round(val / 1000) * 1000;
}

export function generateBaseDataset(): WeeklySegmentRow[] {
  const rows: WeeklySegmentRow[] = [];

  WEEKS.forEach((week, wIdx) => {
    BUSINESS_UNITS.forEach((bu, bIdx) => {
      const profile = BU_PROFILES[bu];
      REGIONS.forEach((region, rIdx) => {
        const reg = REGION_WEIGHTS[region];
        const seed = (wIdx + 1) * 100 + (bIdx + 1) * 17 + (rIdx + 1) * 7;
        const n1 = seededNoise(seed) - 0.5; // -0.5..0.5
        const n2 = seededNoise(seed + 31) - 0.5;
        const n3 = seededNoise(seed + 79) - 0.5;

        const isLicense = bu === 'Enterprise Licenses';
        const season = isLicense ? week.licenseBoost : week.seasonality;

        const budgetRevenue = round100(profile.baseRev * reg.weight * season * (1 + n1 * 0.03));

        // Realistic executive storyline:
        // Cloud Platform & APAC outperforming; Managed Services delivery cost pressure;
        // W50-W52 Q4 enterprise surge; W48 slight holiday dip in EMEA & Advisory
        let revMultiplier = 1 + n2 * 0.055;
        if (bu === 'Cloud Platform' && (region === 'North America' || region === 'APAC')) {
          revMultiplier += 0.038;
        }
        if (bu === 'Enterprise Licenses' && wIdx >= 9) {
          revMultiplier += 0.065;
        }
        if (bu === 'Strategic Advisory' && region === 'EMEA' && wIdx >= 6) {
          revMultiplier -= 0.048;
        }
        if (week.weekId === 'W48' && region === 'North America') {
          revMultiplier -= 0.035;
        }
        if (region === 'LATAM' && wIdx >= 8) {
          revMultiplier -= 0.028;
        }

        const revenue = round100(budgetRevenue * revMultiplier * reg.growthBias);
        const forecastRevenue = round100(budgetRevenue * (1 + (revMultiplier - 1) * 0.68 + n3 * 0.012));

        // Reconciled revenue mix sums strictly to revenue
        const newLogo = round100(revenue * (profile.mix.newLogo + n2 * 0.02));
        const expansion = round100(revenue * (profile.mix.expansion + n1 * 0.02));
        const churn = -round100(Math.abs(revenue * (Math.abs(profile.mix.churn) + n3 * 0.01)));
        const renewal = revenue - newLogo - expansion - churn;

        // Cost builder
        const buildCosts = (base: number, mult: number, costBias: number): CostBreakdown => {
          const cf = reg.costFactor * costBias;
          // Hosting spike in W49-W52 for Cloud Platform to tell a real exec story
          const cloudSpike =
            bu === 'Cloud Platform' && wIdx >= 8 ? 1.11 + (wIdx - 8) * 0.02 : 1.0;
          // Managed services payroll overrun pressure
          const payrollPressure = bu === 'Managed Services' ? 1.045 : 1.0;
          // S&M Q4 campaign push in W50-W52
          const smPush = wIdx >= 9 ? 1.08 : 1.0;

          return {
            hostingCloud: round100(base * profile.cogsShare.hosting * cf * mult * cloudSpike),
            deliveryPayroll: round100(base * profile.cogsShare.payroll * cf * payrollPressure),
            thirdPartyLicensing: round100(base * profile.cogsShare.licensing * cf * mult),
            customerSupport: round100(base * profile.cogsShare.support * cf),
            engineeringRd: round100(base * profile.opexShare.rd * cf * (1 + n3 * 0.02)),
            salesMarketing: round100(base * profile.opexShare.sm * cf * smPush * (1 + n2 * 0.03)),
            generalAdmin: round100(base * profile.opexShare.ga * cf * (1 + n1 * 0.015)),
            facilitiesIt: round100(base * profile.opexShare.fit * cf),
            depreciationAmort: round100(base * profile.opexShare.da * reg.costFactor),
          };
        };

        const budgetCosts: CostBreakdown = {
          hostingCloud: round100(budgetRevenue * profile.cogsShare.hosting * reg.costFactor),
          deliveryPayroll: round100(budgetRevenue * profile.cogsShare.payroll * reg.costFactor),
          thirdPartyLicensing: round100(budgetRevenue * profile.cogsShare.licensing * reg.costFactor),
          customerSupport: round100(budgetRevenue * profile.cogsShare.support * reg.costFactor),
          engineeringRd: round100(budgetRevenue * profile.opexShare.rd * reg.costFactor),
          salesMarketing: round100(budgetRevenue * profile.opexShare.sm * reg.costFactor),
          generalAdmin: round100(budgetRevenue * profile.opexShare.ga * reg.costFactor),
          facilitiesIt: round100(budgetRevenue * profile.opexShare.fit * reg.costFactor),
          depreciationAmort: round100(budgetRevenue * profile.opexShare.da * reg.costFactor),
        };

        const actualCostBias = 1 + n3 * 0.035 + (wIdx >= 10 ? 0.015 : 0);
        const costs = buildCosts(revenue, 1, actualCostBias);

        const forecastCosts: CostBreakdown = {
          hostingCloud: round100((budgetCosts.hostingCloud + costs.hostingCloud) / 2),
          deliveryPayroll: round100((budgetCosts.deliveryPayroll * 0.4 + costs.deliveryPayroll * 0.6)),
          thirdPartyLicensing: round100((budgetCosts.thirdPartyLicensing + costs.thirdPartyLicensing) / 2),
          customerSupport: round100((budgetCosts.customerSupport + costs.customerSupport) / 2),
          engineeringRd: round100((budgetCosts.engineeringRd + costs.engineeringRd) / 2),
          salesMarketing: round100((budgetCosts.salesMarketing * 0.45 + costs.salesMarketing * 0.55)),
          generalAdmin: round100((budgetCosts.generalAdmin + costs.generalAdmin) / 2),
          facilitiesIt: round100((budgetCosts.facilitiesIt + costs.facilitiesIt) / 2),
          depreciationAmort: budgetCosts.depreciationAmort,
        };

        const headcount = Math.max(
          4,
          Math.round(profile.headcountBase * reg.weight * (1 + wIdx * 0.004))
        );
        const activeAccounts = Math.max(
          6,
          Math.round(profile.accountsBase * reg.weight * (1 + wIdx * 0.008 + n2 * 0.01))
        );
        const newCustomers = Math.max(
          1,
          Math.round(newLogo / (bu === 'Enterprise Licenses' ? 3500000 : bu === 'Cloud Platform' ? 1200000 : 2300000))
        );
        const cacSpend = round100(costs.salesMarketing * 0.62);
        const pipelineValue = round100(revenue * (3.1 + n2 * 0.45));

        rows.push({
          weekId: week.weekId,
          weekIndex: week.weekIndex,
          dateRange: week.dateRange,
          shortDate: week.shortDate,
          quarterLabel: week.quarterLabel,
          businessUnit: bu,
          region,
          revenue,
          budgetRevenue,
          forecastRevenue,
          revenueMix: {newLogo, expansion, renewal, churn},
          costs,
          budgetCosts,
          forecastCosts,
          headcount,
          activeAccounts,
          newCustomers,
          cacSpend,
          pipelineValue,
          targetMarginPct: profile.targetMargin * 100,
        });
      });
    });
  });

  return rows;
}

export const INITIAL_EXECUTIVE_NOTES: Record<string, ExecutiveNote> = {
  W52: {
    weekId: 'W52',
    headline:
      'Q4 close acceleration lifted weekly revenue above plan, led by Enterprise License renewals and Cloud Platform expansion in North America & APAC.',
    revenueHighlight:
      'Cloud Platform expansion bookings outperformed budget on high-tier seat upgrades, while Enterprise Licenses delivered strong end-of-year multi-year renewals.',
    costHighlight:
      'Hosting & Cloud Infrastructure ran ahead of budget due to Q4 peak usage burst; Managed Services delivery payroll remains under margin watch from overtime utilization.',
    updatedAt: 'Dec 27, 2026',
    actionItems: [
      {
        id: 'act-1',
        title: 'Commit reserved GPU/compute instances for Q1 capacity',
        owner: 'VP Infrastructure',
        dueDate: 'Jan 12, 2027',
        status: 'In Progress',
        impactInr: 5800000,
      },
      {
        id: 'act-2',
        title: 'Rebalance Managed Services bench across EMEA delivery pods',
        owner: 'COO',
        dueDate: 'Jan 19, 2027',
        status: 'Open',
        impactInr: 3600000,
      },
      {
        id: 'act-3',
        title: 'Audit Q4 S&M paid search spend by CAC payback cohort',
        owner: 'CMO',
        dueDate: 'Jan 8, 2027',
        status: 'In Progress',
        impactInr: 4500000,
      },
    ],
  },
  W51: {
    weekId: 'W51',
    headline:
      'Strong pre-holiday renewal velocity offset lower Strategic Advisory billing days in EMEA.',
    revenueHighlight:
      'APAC Cloud Platform maintained the highest run rate across all four regions.',
    costHighlight:
      'Sales & Marketing campaign pacing increased as planned to capture year-end enterprise budget flush.',
    updatedAt: 'Dec 20, 2026',
    actionItems: [
      {
        id: 'act-4',
        title: 'Confirm EMEA Q1 advisory backlog staffing coverage',
        owner: 'Head of Advisory',
        dueDate: 'Jan 5, 2027',
        status: 'Open',
        impactInr: 2950000,
      },
    ],
  },
};

export function emptyCostBreakdown(): CostBreakdown {
  return {
    hostingCloud: 0,
    deliveryPayroll: 0,
    thirdPartyLicensing: 0,
    customerSupport: 0,
    engineeringRd: 0,
    salesMarketing: 0,
    generalAdmin: 0,
    facilitiesIt: 0,
    depreciationAmort: 0,
  };
}

export function sumCogs(c: CostBreakdown): number {
  return c.hostingCloud + c.deliveryPayroll + c.thirdPartyLicensing + c.customerSupport;
}

export function sumOpex(c: CostBreakdown): number {
  return c.engineeringRd + c.salesMarketing + c.generalAdmin + c.facilitiesIt;
}

export function sumAllCosts(c: CostBreakdown): number {
  return sumCogs(c) + sumOpex(c);
}

export function aggregateRows(rows: WeeklySegmentRow[]): ComputedFinancials {
  let revenue = 0;
  let budgetRevenue = 0;
  let forecastRevenue = 0;
  const revenueMix = {newLogo: 0, expansion: 0, renewal: 0, churn: 0};
  const costs = emptyCostBreakdown();
  const budgetCosts = emptyCostBreakdown();
  const forecastCosts = emptyCostBreakdown();
  let headcount = 0;
  let activeAccounts = 0;
  let newCustomers = 0;
  let cacSpend = 0;
  let pipelineValue = 0;

  for (const r of rows) {
    revenue += r.revenue;
    budgetRevenue += r.budgetRevenue;
    forecastRevenue += r.forecastRevenue;
    revenueMix.newLogo += r.revenueMix.newLogo;
    revenueMix.expansion += r.revenueMix.expansion;
    revenueMix.renewal += r.revenueMix.renewal;
    revenueMix.churn += r.revenueMix.churn;

    for (const line of COST_LINES) {
      const k = line.key;
      costs[k] += r.costs[k];
      budgetCosts[k] += r.budgetCosts[k];
      forecastCosts[k] += r.forecastCosts[k];
    }

    headcount += r.headcount;
    activeAccounts += r.activeAccounts;
    newCustomers += r.newCustomers;
    cacSpend += r.cacSpend;
    pipelineValue += r.pipelineValue;
  }

  const totalCogs = sumCogs(costs);
  const budgetTotalCogs = sumCogs(budgetCosts);
  const totalOpex = sumOpex(costs);
  const budgetTotalOpex = sumOpex(budgetCosts);
  const totalCost = totalCogs + totalOpex;
  const budgetTotalCost = budgetTotalCogs + budgetTotalOpex;
  const forecastTotalCost = sumAllCosts(forecastCosts);

  const grossProfit = revenue - totalCogs;
  const budgetGrossProfit = budgetRevenue - budgetTotalCogs;
  const ebitda = grossProfit - totalOpex;
  const budgetEbitda = budgetGrossProfit - budgetTotalOpex;
  const forecastEbitda = forecastRevenue - forecastTotalCost;
  const ebit = ebitda - costs.depreciationAmort;
  const budgetEbit = budgetEbitda - budgetCosts.depreciationAmort;

  return {
    revenue,
    budgetRevenue,
    forecastRevenue,
    revenueMix,
    costs,
    budgetCosts,
    forecastCosts,
    totalCogs,
    budgetTotalCogs,
    grossProfit,
    budgetGrossProfit,
    grossMarginPct: revenue > 0 ? (grossProfit / revenue) * 100 : 0,
    budgetGrossMarginPct: budgetRevenue > 0 ? (budgetGrossProfit / budgetRevenue) * 100 : 0,
    totalOpex,
    budgetTotalOpex,
    totalCost,
    budgetTotalCost,
    ebitda,
    budgetEbitda,
    forecastEbitda,
    ebitdaMarginPct: revenue > 0 ? (ebitda / revenue) * 100 : 0,
    budgetEbitdaMarginPct: budgetRevenue > 0 ? (budgetEbitda / budgetRevenue) * 100 : 0,
    ebit,
    budgetEbit,
    headcount,
    activeAccounts,
    newCustomers,
    cacSpend,
    pipelineValue,
  };
}

export function formatMoney(
  inrValue: number,
  currency: CurrencyCode,
  scale: DisplayScale,
  signed = false
): string {
  const {symbol, rate} = CURRENCY_META[currency];
  const converted = inrValue * rate;
  const abs = Math.abs(converted);
  const sign = converted < 0 ? '-' : signed && converted > 0 ? '+' : '';

  if (currency === 'INR') {
    if (scale === 'CR') {
      const val = abs / 10_000_000;
      return `${sign}${symbol}${val.toLocaleString('en-IN', {
        minimumFractionDigits: val >= 100 ? 1 : 2,
        maximumFractionDigits: val >= 100 ? 1 : 2,
      })} Cr`;
    }
    if (scale === 'L') {
      const val = abs / 100_000;
      return `${sign}${symbol}${val.toLocaleString('en-IN', {
        minimumFractionDigits: val < 10 ? 2 : 1,
        maximumFractionDigits: val < 10 ? 2 : 1,
      })} L`;
    }
    return `${sign}${symbol}${Math.round(abs).toLocaleString('en-IN')}`;
  }

  // Non-INR reference conversions map CR -> M and L -> K cleanly
  if (scale === 'CR') {
    const val = abs / 1_000_000;
    return `${sign}${symbol}${val.toFixed(val >= 100 ? 1 : 2)}M`;
  }
  if (scale === 'L') {
    const val = abs / 1_000;
    return `${sign}${symbol}${val.toLocaleString('en-US', {
      minimumFractionDigits: val < 10 ? 1 : 0,
      maximumFractionDigits: val < 10 ? 1 : 0,
    })}K`;
  }
  return `${sign}${symbol}${Math.round(abs).toLocaleString('en-US')}`;
}

export function formatAxisMoney(inrValue: number, currency: CurrencyCode): string {
  const {symbol, rate} = CURRENCY_META[currency];
  const conv = inrValue * rate;
  const abs = Math.abs(conv);
  const sign = conv < 0 ? '-' : '';

  if (currency === 'INR') {
    if (abs >= 10_000_000) {
      const cr = abs / 10_000_000;
      return `${sign}${symbol}${cr >= 10 ? cr.toFixed(0) : cr.toFixed(1)}Cr`;
    }
    if (abs >= 100_000) {
      return `${sign}${symbol}${Math.round(abs / 100_000)}L`;
    }
    if (abs >= 1_000) {
      return `${sign}${symbol}${Math.round(abs / 1_000)}K`;
    }
    return `${sign}${symbol}${Math.round(abs)}`;
  }

  if (abs >= 1_000_000) return `${sign}${symbol}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${symbol}${Math.round(abs / 1_000)}K`;
  return `${sign}${symbol}${Math.round(abs)}`;
}

export function formatPct(val: number, signed = false, decimals = 1): string {
  const sign = val < 0 ? '-' : signed && val > 0 ? '+' : '';
  return `${sign}${Math.abs(val).toFixed(decimals)}%`;
}

export function pctDelta(actual: number, ref: number): number {
  if (Math.abs(ref) < 0.0001) return 0;
  return ((actual - ref) / Math.abs(ref)) * 100;
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
