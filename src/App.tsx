import React, {useEffect, useMemo, useState} from 'react';
import {
  Archive,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Gauge,
  GitCompare,
  Layers,
  LayoutDashboard,
  Menu,
  Printer,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import {
  BusinessUnit,
  CurrencyCode,
  DisplayScale,
  DrillDownTarget,
  ExecutiveNote,
  Region,
  ReportId,
  VarianceAnnotation,
  WeeklySegmentRow,
} from './types/mis';
import {
  BUSINESS_UNITS,
  COST_LINES,
  CURRENCY_META,
  INITIAL_EXECUTIVE_NOTES,
  REGIONS,
  WEEKS,
  aggregateRows,
  downloadCsv,
  generateBaseDataset,
} from './data/weeklyMisData';
import {ExecutiveSummaryReport} from './components/reports/ExecutiveSummaryReport';
import {RevenueAnalysisReport} from './components/reports/RevenueAnalysisReport';
import {CostOpexReport} from './components/reports/CostOpexReport';
import {PnlStatementReport} from './components/reports/PnlStatementReport';
import {BudgetVarianceReport} from './components/reports/BudgetVarianceReport';
import {UnitEconomicsReport} from './components/reports/UnitEconomicsReport';
import {PackArchiveReport} from './components/reports/PackArchiveReport';
import {DrillDownDrawer} from './components/DrillDownDrawer';
import {UploadDataModal} from './components/UploadDataModal';

const STORAGE_KEYS = {
  dataset: 'ledgerline_mis_dataset_v2',
  notes: 'ledgerline_mis_notes_v2',
  annotations: 'ledgerline_mis_annotations_v2',
  prefs: 'ledgerline_mis_prefs_v2',
};

interface NavItem {
  id: ReportId;
  label: string;
  shortTitle: string;
  description: string;
  section: 'Reports' | 'Distribution';
  icon: React.ComponentType<{className?: string}>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'executive',
    label: 'Executive Summary',
    shortTitle: 'Executive Summary',
    description: 'Boardroom weekly snapshot across revenue, cost, EBITDA margin, and action items.',
    section: 'Reports',
    icon: LayoutDashboard,
  },
  {
    id: 'revenue',
    label: 'Revenue Analysis',
    shortTitle: 'Revenue Analysis',
    description: 'Business unit mix, regional performance, bookings streams, and active pipeline coverage.',
    section: 'Reports',
    icon: TrendingUp,
  },
  {
    id: 'cost',
    label: 'Cost & OpEx Ledger',
    shortTitle: 'Cost & OpEx Ledger',
    description: 'COGS versus OpEx trends, fixed/variable mix, and department variance tracking.',
    section: 'Reports',
    icon: Layers,
  },
  {
    id: 'pnl',
    label: 'P&L Margin Bridge',
    shortTitle: 'P&L Margin Bridge',
    description: 'Weekly structured income statement with WoW, Budget, and QTD cumulative columns.',
    section: 'Reports',
    icon: FileSpreadsheet,
  },
  {
    id: 'variance',
    label: 'Budget vs Actual',
    shortTitle: 'Budget vs Actual',
    description: 'Reconciled EBITDA variance bridge, rolling forecast accuracy, and department notes.',
    section: 'Reports',
    icon: GitCompare,
  },
  {
    id: 'unit-economics',
    label: 'Unit Economics',
    shortTitle: 'Unit Economics',
    description: 'Revenue per FTE, CAC payback, Rule of 40 trajectory, and segment margin heatmap.',
    section: 'Reports',
    icon: Gauge,
  },
  {
    id: 'archive',
    label: 'Weekly Pack & CSV',
    shortTitle: 'Weekly Pack & CSV',
    description: 'Load historical weeks, import updated CSV extracts, and print board briefings.',
    section: 'Distribution',
    icon: Archive,
  },
];

function createEmptyNote(weekId: string): ExecutiveNote {
  const meta = WEEKS.find((w) => w.weekId === weekId);
  return {
    weekId,
    headline: `Weekly revenue and cost results compiled for ${weekId} (${meta?.dateRange || 'FY26'}).`,
    revenueHighlight: 'Click Edit Brief to record key bookings, renewals, or regional mix observations for leadership.',
    costHighlight: 'Click Edit Brief to note hosting, payroll, or S&M spend variances requiring executive attention.',
    actionItems: [],
    updatedAt: meta?.shortDate || 'Today',
  };
}

export default function App() {
  const [allRows, setAllRows] = useState<WeeklySegmentRow[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.dataset);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to baseline
    }
    return generateBaseDataset();
  });

  const [hasCustomImport, setHasCustomImport] = useState<boolean>(() => {
    return !!localStorage.getItem(STORAGE_KEYS.dataset);
  });

  const [notes, setNotes] = useState<Record<string, ExecutiveNote>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.notes);
      if (saved) return {...INITIAL_EXECUTIVE_NOTES, ...JSON.parse(saved)};
    } catch {
      // ignore
    }
    return INITIAL_EXECUTIVE_NOTES;
  });

  const [annotations, setAnnotations] = useState<Record<string, VarianceAnnotation>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.annotations);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      'W52|Cloud Platform|hostingCloud': {
        key: 'W52|Cloud Platform|hostingCloud',
        note: 'On-demand GPU burst capacity ahead of Q1 reserved instance lock.',
        owner: 'VP Infrastructure',
        updatedAt: 'Dec 26',
      },
      'W52|Managed Services|deliveryPayroll': {
        key: 'W52|Managed Services|deliveryPayroll',
        note: 'Year-end client migration overtime across NA & EMEA delivery pods.',
        owner: 'COO',
        updatedAt: 'Dec 26',
      },
      'W52|Enterprise Licenses|revenue': {
        key: 'W52|Enterprise Licenses|revenue',
        note: 'Two multi-year Fortune 500 renewals closed ahead of Q1 schedule.',
        owner: 'CRO',
        updatedAt: 'Dec 27',
      },
    };
  });

  const [activeReport, setActiveReport] = useState<ReportId>('executive');
  const [selectedWeekId, setSelectedWeekId] = useState<string>('W52');
  const [selectedBu, setSelectedBu] = useState<'ALL' | BusinessUnit>('ALL');
  const [selectedRegion, setSelectedRegion] = useState<'ALL' | Region>('ALL');
  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_KEYS.prefs) || '{}');
      if (p.currency && CURRENCY_META[p.currency as CurrencyCode]) return p.currency;
    } catch {
      // ignore
    }
    return 'INR';
  });
  const [scale, setScale] = useState<DisplayScale>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_KEYS.prefs) || '{}');
      if (p.scale === 'L' || p.scale === 'CR' || p.scale === 'EXACT') return p.scale;
    } catch {
      // ignore
    }
    return 'CR';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [drillDownTarget, setDrillDownTarget] = useState<DrillDownTarget | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify({currency, scale}));
    } catch {
      // ignore
    }
  }, [currency, scale]);

  const handleSaveNote = (updated: ExecutiveNote) => {
    const next = {...notes, [updated.weekId]: updated};
    setNotes(next);
    try {
      localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSaveAnnotation = (ann: VarianceAnnotation) => {
    const next = {...annotations, [ann.key]: ann};
    setAnnotations(next);
    try {
      localStorage.setItem(STORAGE_KEYS.annotations, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleImportRows = (imported: WeeklySegmentRow[]) => {
    const merged = [...allRows];
    imported.forEach((row) => {
      const i = merged.findIndex(
        (r) =>
          r.weekId === row.weekId &&
          r.businessUnit === row.businessUnit &&
          r.region === row.region
      );
      if (i >= 0) merged[i] = row;
      else merged.push(row);
    });
    setAllRows(merged);
    setHasCustomImport(true);
    try {
      localStorage.setItem(STORAGE_KEYS.dataset, JSON.stringify(merged));
    } catch {
      // ignore
    }
  };

  const handleResetDataset = () => {
    const base = generateBaseDataset();
    setAllRows(base);
    setHasCustomImport(false);
    localStorage.removeItem(STORAGE_KEYS.dataset);
  };

  const filteredAllWeeksRows = useMemo(() => {
    return allRows.filter((r) => {
      if (selectedBu !== 'ALL' && r.businessUnit !== selectedBu) return false;
      if (selectedRegion !== 'ALL' && r.region !== selectedRegion) return false;
      return true;
    });
  }, [allRows, selectedBu, selectedRegion]);

  const weekMeta = WEEKS.find((w) => w.weekId === selectedWeekId) || WEEKS[WEEKS.length - 1];
  const weekIdx = WEEKS.findIndex((w) => w.weekId === selectedWeekId);
  const priorWeekId = weekIdx > 0 ? WEEKS[weekIdx - 1].weekId : selectedWeekId;

  const weekRows = useMemo(
    () => filteredAllWeeksRows.filter((r) => r.weekId === selectedWeekId),
    [filteredAllWeeksRows, selectedWeekId]
  );

  const priorWeekRows = useMemo(
    () => filteredAllWeeksRows.filter((r) => r.weekId === priorWeekId),
    [filteredAllWeeksRows, priorWeekId]
  );

  const qtdRows = useMemo(
    () => filteredAllWeeksRows.filter((r) => r.weekIndex <= weekMeta.weekIndex),
    [filteredAllWeeksRows, weekMeta.weekIndex]
  );

  const currentAgg = useMemo(() => aggregateRows(weekRows), [weekRows]);
  const priorAgg = useMemo(() => aggregateRows(priorWeekRows), [priorWeekRows]);
  const qtdAgg = useMemo(() => aggregateRows(qtdRows), [qtdRows]);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeReport) || NAV_ITEMS[0];
  const currentNote = notes[selectedWeekId] || createEmptyNote(selectedWeekId);

  const handleExportActiveCsv = () => {
    const {rate} = CURRENCY_META[currency];
    const conv = (v: number) => Math.round(v * rate);
    const prefix = `ledgerline-${activeReport}-${selectedWeekId}-${currency}`;

    if (activeReport === 'pnl') {
      const headers = ['Line Item', `${selectedWeekId} Actual`, 'Prior Week', 'Budget', 'Variance', 'QTD Cumulative'];
      const rows: Array<Array<string | number>> = [
        ['Net Revenue', conv(currentAgg.revenue), conv(priorAgg.revenue), conv(currentAgg.budgetRevenue), conv(currentAgg.revenue - currentAgg.budgetRevenue), conv(qtdAgg.revenue)],
        ['Total COGS', conv(currentAgg.totalCogs), conv(priorAgg.totalCogs), conv(currentAgg.budgetTotalCogs), conv(currentAgg.totalCogs - currentAgg.budgetTotalCogs), conv(qtdAgg.totalCogs)],
        ['Gross Profit', conv(currentAgg.grossProfit), conv(priorAgg.grossProfit), conv(currentAgg.budgetGrossProfit), conv(currentAgg.grossProfit - currentAgg.budgetGrossProfit), conv(qtdAgg.grossProfit)],
        ...COST_LINES.filter((c) => c.group === 'OpEx').map((c) => [
          c.label,
          conv(currentAgg.costs[c.key]),
          conv(priorAgg.costs[c.key]),
          conv(currentAgg.budgetCosts[c.key]),
          conv(currentAgg.costs[c.key] - currentAgg.budgetCosts[c.key]),
          conv(qtdAgg.costs[c.key]),
        ]),
        ['EBITDA', conv(currentAgg.ebitda), conv(priorAgg.ebitda), conv(currentAgg.budgetEbitda), conv(currentAgg.ebitda - currentAgg.budgetEbitda), conv(qtdAgg.ebitda)],
        ['D&A', conv(currentAgg.costs.depreciationAmort), conv(priorAgg.costs.depreciationAmort), conv(currentAgg.budgetCosts.depreciationAmort), conv(currentAgg.costs.depreciationAmort - currentAgg.budgetCosts.depreciationAmort), conv(qtdAgg.costs.depreciationAmort)],
        ['EBIT', conv(currentAgg.ebit), conv(priorAgg.ebit), conv(currentAgg.budgetEbit), conv(currentAgg.ebit - currentAgg.budgetEbit), conv(qtdAgg.ebit)],
      ];
      downloadCsv(`${prefix}.csv`, headers, rows);
      return;
    }

    const headers = [
      'Week',
      'Business Unit',
      'Region',
      `Revenue (${currency})`,
      `Budget Revenue (${currency})`,
      `Total Cost (${currency})`,
      `EBITDA (${currency})`,
      'Gross Margin %',
      'EBITDA Margin %',
    ];
    const rows = weekRows.map((r) => {
      const a = aggregateRows([r]);
      return [
        r.weekId,
        r.businessUnit,
        r.region,
        conv(a.revenue),
        conv(a.budgetRevenue),
        conv(a.totalCost),
        conv(a.ebitda),
        a.grossMarginPct.toFixed(1),
        a.ebitdaMarginPct.toFixed(1),
      ];
    });
    downloadCsv(`${prefix}.csv`, headers, rows);
  };

  const handlePrint = () => {
    window.print();
  };

  const shiftWeek = (delta: number) => {
    const nextIdx = weekIdx + delta;
    if (nextIdx >= 0 && nextIdx < WEEKS.length) {
      setSelectedWeekId(WEEKS[nextIdx].weekId);
    }
  };

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-[#1e3a5f] text-white flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap">
              Ledgerline MIS
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="mt-2 text-[11px] text-slate-500">
          Weekly Executive Pack · FY26 Q4
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto mis-scroll px-3 py-4 space-y-5" aria-label="MIS Reports">
        {(['Reports', 'Distribution'] as const).map((section) => (
          <div key={section}>
            <div className="px-2.5 mb-1.5 text-[11px] font-medium text-slate-400">
              {section}
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.section === section).map((item) => {
                const Icon = item.icon;
                const active = activeReport === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveReport(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-navy-50 text-[#1e3a5f] font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#1e3a5f]' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-5 py-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
        <div className="font-medium text-slate-700">Executive Finance Team</div>
        <div>
          {hasCustomImport ? 'Custom CSV loaded' : 'FY26 Q4 baseline'} · {WEEKS.length} weeks
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200 z-30 no-print">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-slate-900/30" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-64 max-w-[82vw] bg-white h-full border-r border-slate-200 shadow-xl z-10">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 print-main">
        {/* Top Bar Contract: Breadcrumb Left + Max 2 Primary Actions Right */}
        <header className="sticky top-0 z-20 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">MIS Reports</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate whitespace-nowrap">
                {activeNav.shortTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1e3a5f] bg-navy-50 border border-navy-100 rounded-md hover:bg-navy-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" /> Upload Data
            </button>
            <button
              type="button"
              onClick={handleExportActiveCsv}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1e3a5f] rounded-md hover:bg-[#132540] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" /> Print Pack
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-5">
          {/* Print-only Executive Briefing Banner */}
          <div className="print-only pb-4 mb-4 border-b border-slate-300">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-500">Ledgerline MIS · Weekly Executive Pack</div>
                <h1 className="text-2xl font-bold text-slate-900 mt-0.5">{activeNav.label}</h1>
              </div>
              <div className="text-right text-xs text-slate-600 font-num">
                <div>{selectedWeekId} · {weekMeta.dateRange}</div>
                <div>
                  BU: {selectedBu === 'ALL' ? 'Consolidated' : selectedBu} · Region:{' '}
                  {selectedRegion === 'ALL' ? 'Global' : selectedRegion} · {currency} ({scale})
                </div>
              </div>
            </div>
          </div>

          {/* Page Title & Metadata */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 no-print">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {activeNav.label}
              </h1>
              <p className="mt-1 text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>{activeNav.description}</span>
              </p>
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-1.5 whitespace-nowrap shrink-0 font-num">
              <span className="font-semibold text-slate-700">{selectedWeekId}</span>
              <span aria-hidden="true">·</span>
              <span className="font-sans">{weekMeta.dateRange}</span>
              <span aria-hidden="true">·</span>
              <span>{weekMeta.quarterLabel}</span>
            </div>
          </div>

          {/* Workspace Filter & Reporting Controls Bar */}
          <div className="no-print bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Week Stepper */}
              <div className="inline-flex items-center border border-slate-200 rounded-md overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => shiftWeek(-1)}
                  disabled={weekIdx <= 0}
                  className="px-2 py-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer border-r border-slate-200"
                  aria-label="Previous week"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <select
                  value={selectedWeekId}
                  onChange={(e) => setSelectedWeekId(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-num font-medium text-slate-900 bg-white focus:outline-none cursor-pointer"
                  aria-label="Select reporting week"
                >
                  {[...WEEKS].reverse().map((w) => (
                    <option key={w.weekId} value={w.weekId}>
                      {w.weekId} · {w.shortDate}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => shiftWeek(1)}
                  disabled={weekIdx >= WEEKS.length - 1}
                  className="px-2 py-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer border-l border-slate-200"
                  aria-label="Next week"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Business Unit Filter */}
              <select
                value={selectedBu}
                onChange={(e) => setSelectedBu(e.target.value as 'ALL' | BusinessUnit)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md focus:outline-none cursor-pointer"
                aria-label="Filter by Business Unit"
              >
                <option value="ALL">All Business Units</option>
                {BUSINESS_UNITS.map((bu) => (
                  <option key={bu} value={bu}>
                    {bu}
                  </option>
                ))}
              </select>

              {/* Region Filter */}
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value as 'ALL' | Region)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md focus:outline-none cursor-pointer"
                aria-label="Filter by Region"
              >
                <option value="ALL">All Regions</option>
                {REGIONS.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                  </option>
                ))}
              </select>

              {(selectedBu !== 'ALL' || selectedRegion !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBu('ALL');
                    setSelectedRegion('ALL');
                  }}
                  className="text-xs font-medium text-[#1e3a5f] hover:underline px-1.5 cursor-pointer whitespace-nowrap"
                >
                  Clear filters
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md focus:outline-none cursor-pointer"
                aria-label="Reporting currency"
              >
                {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                  <option key={code} value={code}>
                    {CURRENCY_META[code].label}
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200" role="group" aria-label="Unit scale">
                {([
                  {id: 'CR', label: currency === 'INR' ? 'Cr' : 'M'},
                  {id: 'L', label: currency === 'INR' ? 'L' : 'K'},
                  {id: 'EXACT', label: 'Exact'},
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScale(opt.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      scale === opt.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Active Report Body */}
          <section>
            {activeReport === 'executive' && (
              <ExecutiveSummaryReport
                currentAgg={currentAgg}
                priorAgg={priorAgg}
                weekRows={weekRows}
                filteredAllWeeksRows={filteredAllWeeksRows}
                selectedWeekId={selectedWeekId}
                currency={currency}
                scale={scale}
                note={currentNote}
                onSaveNote={handleSaveNote}
                onDrillDown={setDrillDownTarget}
              />
            )}

            {activeReport === 'revenue' && (
              <RevenueAnalysisReport
                currentAgg={currentAgg}
                priorAgg={priorAgg}
                weekRows={weekRows}
                filteredAllWeeksRows={filteredAllWeeksRows}
                selectedWeekId={selectedWeekId}
                currency={currency}
                scale={scale}
                onDrillDown={setDrillDownTarget}
              />
            )}

            {activeReport === 'cost' && (
              <CostOpexReport
                currentAgg={currentAgg}
                priorAgg={priorAgg}
                filteredAllWeeksRows={filteredAllWeeksRows}
                selectedWeekId={selectedWeekId}
                currency={currency}
                scale={scale}
                onDrillDown={setDrillDownTarget}
              />
            )}

            {activeReport === 'pnl' && (
              <PnlStatementReport
                currentAgg={currentAgg}
                priorAgg={priorAgg}
                qtdAgg={qtdAgg}
                filteredAllWeeksRows={filteredAllWeeksRows}
                selectedWeekId={selectedWeekId}
                currency={currency}
                scale={scale}
              />
            )}

            {activeReport === 'variance' && (
              <BudgetVarianceReport
                currentAgg={currentAgg}
                weekRows={weekRows}
                filteredAllWeeksRows={filteredAllWeeksRows}
                selectedWeekId={selectedWeekId}
                currency={currency}
                scale={scale}
                annotations={annotations}
                onSaveAnnotation={handleSaveAnnotation}
              />
            )}

            {activeReport === 'unit-economics' && (
              <UnitEconomicsReport
                currentAgg={currentAgg}
                priorAgg={priorAgg}
                weekRows={weekRows}
                filteredAllWeeksRows={filteredAllWeeksRows}
                selectedWeekId={selectedWeekId}
                currency={currency}
                scale={scale}
                onDrillDown={setDrillDownTarget}
              />
            )}

            {activeReport === 'archive' && (
              <PackArchiveReport
                allRows={allRows}
                selectedWeekId={selectedWeekId}
                currency={currency}
                scale={scale}
                onSelectWeek={(w) => {
                  setSelectedWeekId(w);
                  setActiveReport('executive');
                }}
                onResetDataset={handleResetDataset}
                hasCustomImport={hasCustomImport}
                onPrint={handlePrint}
                onOpenUpload={() => setUploadModalOpen(true)}
              />
            )}
          </section>
        </main>
      </div>

      {/* Interactive Drill-Down Side Panel */}
      <DrillDownDrawer
        target={drillDownTarget}
        allRows={filteredAllWeeksRows}
        selectedWeekId={selectedWeekId}
        currency={currency}
        scale={scale}
        onClose={() => setDrillDownTarget(null)}
      />

      {/* Dedicated Revenue & Cost Upload Modal */}
      <UploadDataModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        allRows={allRows}
        selectedWeekId={selectedWeekId}
        onImportRows={handleImportRows}
      />
    </div>
  );
}
