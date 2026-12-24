import React, {useRef, useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import {BusinessUnit, Region, WeeklySegmentRow} from '../types/mis';
import {
  BUSINESS_UNITS,
  REGIONS,
  WEEKS,
  downloadCsv,
  formatMoney,
} from '../data/weeklyMisData';

type UploadTab = 'revenue' | 'cost' | 'combined' | 'manual';

interface UploadDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  allRows: WeeklySegmentRow[];
  selectedWeekId: string;
  onImportRows: (rows: WeeklySegmentRow[]) => void;
}

interface ParsedPreview {
  rows: WeeklySegmentRow[];
  skipped: number;
  totalRevenue: number;
  totalCost: number;
  mode: 'revenue' | 'cost' | 'combined';
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function parseAmount(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const cleaned = raw.replace(/[₹$€£,\s]/g, '');
  if (!cleaned) return fallback;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

export const UploadDataModal: React.FC<UploadDataModalProps> = ({
  isOpen,
  onClose,
  allRows,
  selectedWeekId,
  onImportRows,
}) => {
  const [tab, setTab] = useState<UploadTab>('revenue');
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<ParsedPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Manual entry state (INR ₹)
  const [mWeek, setMWeek] = useState(selectedWeekId);
  const [mBu, setMBu] = useState<BusinessUnit>('Cloud Platform');
  const [mRegion, setMRegion] = useState<Region>('North America');
  const [mRevenue, setMRevenue] = useState('');
  const [mBudgetRev, setMBudgetRev] = useState('');
  const [mHosting, setMHosting] = useState('');
  const [mPayroll, setMPayroll] = useState('');
  const [mLicensing, setMLicensing] = useState('');
  const [mSupport, setMSupport] = useState('');
  const [mRd, setMRd] = useState('');
  const [mSm, setMSm] = useState('');
  const [mGa, setMGa] = useState('');
  const [mFit, setMFit] = useState('');
  const [mDa, setMDa] = useState('');
  const [manualSuccess, setManualSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const findExisting = (weekId: string, bu: BusinessUnit, region: Region) =>
    allRows.find((r) => r.weekId === weekId && r.businessUnit === bu && r.region === region);

  const handleLoadCurrentIntoManual = () => {
    const existing = findExisting(mWeek, mBu, mRegion);
    if (!existing) return;
    setMRevenue(String(existing.revenue));
    setMBudgetRev(String(existing.budgetRevenue));
    setMHosting(String(existing.costs.hostingCloud));
    setMPayroll(String(existing.costs.deliveryPayroll));
    setMLicensing(String(existing.costs.thirdPartyLicensing));
    setMSupport(String(existing.costs.customerSupport));
    setMRd(String(existing.costs.engineeringRd));
    setMSm(String(existing.costs.salesMarketing));
    setMGa(String(existing.costs.generalAdmin));
    setMFit(String(existing.costs.facilitiesIt));
    setMDa(String(existing.costs.depreciationAmort));
    setManualSuccess(null);
  };

  const downloadTemplate = (kind: 'revenue' | 'cost' | 'combined') => {
    const sample = allRows.filter((r) => r.weekId === selectedWeekId).slice(0, 6);
    if (kind === 'revenue') {
      downloadCsv(
        `ledgerline-revenue-inr-${selectedWeekId}.csv`,
        ['weekId', 'businessUnit', 'region', 'revenue', 'budgetRevenue', 'newLogo', 'expansion', 'renewal', 'churn'],
        sample.map((r) => [
          r.weekId,
          r.businessUnit,
          r.region,
          r.revenue,
          r.budgetRevenue,
          r.revenueMix.newLogo,
          r.revenueMix.expansion,
          r.revenueMix.renewal,
          r.revenueMix.churn,
        ])
      );
      return;
    }
    if (kind === 'cost') {
      downloadCsv(
        `ledgerline-cost-inr-${selectedWeekId}.csv`,
        [
          'weekId',
          'businessUnit',
          'region',
          'hostingCloud',
          'deliveryPayroll',
          'thirdPartyLicensing',
          'customerSupport',
          'engineeringRd',
          'salesMarketing',
          'generalAdmin',
          'facilitiesIt',
          'depreciationAmort',
        ],
        sample.map((r) => [
          r.weekId,
          r.businessUnit,
          r.region,
          r.costs.hostingCloud,
          r.costs.deliveryPayroll,
          r.costs.thirdPartyLicensing,
          r.costs.customerSupport,
          r.costs.engineeringRd,
          r.costs.salesMarketing,
          r.costs.generalAdmin,
          r.costs.facilitiesIt,
          r.costs.depreciationAmort,
        ])
      );
      return;
    }
    downloadCsv(
      `ledgerline-combined-inr-${selectedWeekId}.csv`,
      [
        'weekId',
        'businessUnit',
        'region',
        'revenue',
        'budgetRevenue',
        'hostingCloud',
        'deliveryPayroll',
        'thirdPartyLicensing',
        'customerSupport',
        'engineeringRd',
        'salesMarketing',
        'generalAdmin',
        'facilitiesIt',
        'depreciationAmort',
      ],
      sample.map((r) => [
        r.weekId,
        r.businessUnit,
        r.region,
        r.revenue,
        r.budgetRevenue,
        r.costs.hostingCloud,
        r.costs.deliveryPayroll,
        r.costs.thirdPartyLicensing,
        r.costs.customerSupport,
        r.costs.engineeringRd,
        r.costs.salesMarketing,
        r.costs.generalAdmin,
        r.costs.facilitiesIt,
        r.costs.depreciationAmort,
      ])
    );
  };

  const processCsvText = (text: string, mode: 'revenue' | 'cost' | 'combined') => {
    setError(null);
    setPreview(null);
    const lines = text.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      setError('CSV must include a header row and at least one data row.');
      return;
    }

    const headers = splitCsvLine(lines[0]).map((h) => h.replace(/^"|"$/g, ''));
    const requiredBase = ['weekId', 'businessUnit', 'region'];
    const requiredExtra =
      mode === 'revenue' ? ['revenue'] : mode === 'cost' ? [] : ['revenue'];
    const missing = [...requiredBase, ...requiredExtra].filter((c) => !headers.includes(c));
    if (missing.length > 0) {
      setError(`Missing required column(s): ${missing.join(', ')}. Please download the ${mode} template.`);
      return;
    }

    const idx = (name: string) => headers.indexOf(name);
    const parsedRows: WeeklySegmentRow[] = [];
    let skipped = 0;

    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i]);
      const weekId = cols[idx('weekId')] || selectedWeekId;
      const bu = cols[idx('businessUnit')] as BusinessUnit;
      const region = cols[idx('region')] as Region;
      if (!BUSINESS_UNITS.includes(bu) || !REGIONS.includes(region)) {
        skipped++;
        continue;
      }

      const existing = findExisting(weekId, bu, region);
      const weekMeta = WEEKS.find((w) => w.weekId === weekId) || WEEKS[WEEKS.length - 1];
      const val = (col: string, fb: number) => {
        const p = idx(col);
        return p === -1 ? fb : parseAmount(cols[p], fb);
      };

      const baseRow: WeeklySegmentRow = existing
        ? {
            ...existing,
            revenueMix: {...existing.revenueMix},
            costs: {...existing.costs},
            budgetCosts: {...existing.budgetCosts},
            forecastCosts: {...existing.forecastCosts},
          }
        : {
            weekId,
            weekIndex: weekMeta.weekIndex,
            dateRange: weekMeta.dateRange,
            shortDate: weekMeta.shortDate,
            quarterLabel: weekMeta.quarterLabel,
            businessUnit: bu,
            region,
            revenue: 0,
            budgetRevenue: 0,
            forecastRevenue: 0,
            revenueMix: {newLogo: 0, expansion: 0, renewal: 0, churn: 0},
            costs: {
              hostingCloud: 0,
              deliveryPayroll: 0,
              thirdPartyLicensing: 0,
              customerSupport: 0,
              engineeringRd: 0,
              salesMarketing: 0,
              generalAdmin: 0,
              facilitiesIt: 0,
              depreciationAmort: 0,
            },
            budgetCosts: {
              hostingCloud: 0,
              deliveryPayroll: 0,
              thirdPartyLicensing: 0,
              customerSupport: 0,
              engineeringRd: 0,
              salesMarketing: 0,
              generalAdmin: 0,
              facilitiesIt: 0,
              depreciationAmort: 0,
            },
            forecastCosts: {
              hostingCloud: 0,
              deliveryPayroll: 0,
              thirdPartyLicensing: 0,
              customerSupport: 0,
              engineeringRd: 0,
              salesMarketing: 0,
              generalAdmin: 0,
              facilitiesIt: 0,
              depreciationAmort: 0,
            },
            headcount: 50,
            activeAccounts: 80,
            newCustomers: 4,
            cacSpend: 0,
            pipelineValue: 0,
            targetMarginPct: 68,
          };

      if (mode === 'revenue' || mode === 'combined') {
        const rev = val('revenue', baseRow.revenue);
        const budRev = val('budgetRevenue', baseRow.budgetRevenue || rev);
        baseRow.revenue = rev;
        baseRow.budgetRevenue = budRev;
        baseRow.forecastRevenue = Math.round((rev + budRev) / 2);

        const hasMix =
          idx('newLogo') !== -1 ||
          idx('expansion') !== -1 ||
          idx('renewal') !== -1 ||
          idx('churn') !== -1;

        if (hasMix) {
          const newLogo = val('newLogo', Math.round(rev * 0.22));
          const expansion = val('expansion', Math.round(rev * 0.25));
          const churnRaw = val('churn', -Math.round(rev * 0.05));
          const churn = churnRaw > 0 ? -churnRaw : churnRaw;
          const renewal =
            idx('renewal') !== -1 ? val('renewal', rev - newLogo - expansion - churn) : rev - newLogo - expansion - churn;
          baseRow.revenueMix = {newLogo, expansion, renewal, churn};
        } else {
          const newLogo = Math.round(rev * 0.22);
          const expansion = Math.round(rev * 0.25);
          const churn = -Math.round(rev * 0.05);
          baseRow.revenueMix = {newLogo, expansion, renewal: rev - newLogo - expansion - churn, churn};
        }
      }

      if (mode === 'cost' || mode === 'combined') {
        baseRow.costs = {
          hostingCloud: val('hostingCloud', baseRow.costs.hostingCloud),
          deliveryPayroll: val('deliveryPayroll', baseRow.costs.deliveryPayroll),
          thirdPartyLicensing: val('thirdPartyLicensing', baseRow.costs.thirdPartyLicensing),
          customerSupport: val('customerSupport', baseRow.costs.customerSupport),
          engineeringRd: val('engineeringRd', baseRow.costs.engineeringRd),
          salesMarketing: val('salesMarketing', baseRow.costs.salesMarketing),
          generalAdmin: val('generalAdmin', baseRow.costs.generalAdmin),
          facilitiesIt: val('facilitiesIt', baseRow.costs.facilitiesIt),
          depreciationAmort: val('depreciationAmort', baseRow.costs.depreciationAmort),
        };
        baseRow.cacSpend = Math.round(baseRow.costs.salesMarketing * 0.62);
      }

      parsedRows.push(baseRow);
    }

    if (parsedRows.length === 0) {
      setError('No valid Business Unit & Region rows matched. Check spelling against template values.');
      return;
    }

    const totalRevenue = parsedRows.reduce((s, r) => s + r.revenue, 0);
    const totalCost = parsedRows.reduce(
      (s, r) =>
        s +
        r.costs.hostingCloud +
        r.costs.deliveryPayroll +
        r.costs.thirdPartyLicensing +
        r.costs.customerSupport +
        r.costs.engineeringRd +
        r.costs.salesMarketing +
        r.costs.generalAdmin +
        r.costs.facilitiesIt,
      0
    );

    setPreview({rows: parsedRows, skipped, totalRevenue, totalCost, mode});
  };

  const handleFile = (file: File | undefined) => {
    if (!file || tab === 'manual') return;
    const reader = new FileReader();
    reader.onload = () => processCsvText(String(reader.result || ''), tab);
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (!preview) return;
    onImportRows(preview.rows);
    setPreview(null);
    onClose();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const existing = findExisting(mWeek, mBu, mRegion);
    const weekMeta = WEEKS.find((w) => w.weekId === mWeek) || WEEKS[WEEKS.length - 1];
    const rev = parseAmount(mRevenue, existing?.revenue ?? 0);
    const budRev = parseAmount(mBudgetRev, existing?.budgetRevenue ?? rev);

    const newLogo = Math.round(rev * 0.22);
    const expansion = Math.round(rev * 0.25);
    const churn = -Math.round(rev * 0.05);

    const costs = {
      hostingCloud: parseAmount(mHosting, existing?.costs.hostingCloud ?? 0),
      deliveryPayroll: parseAmount(mPayroll, existing?.costs.deliveryPayroll ?? 0),
      thirdPartyLicensing: parseAmount(mLicensing, existing?.costs.thirdPartyLicensing ?? 0),
      customerSupport: parseAmount(mSupport, existing?.costs.customerSupport ?? 0),
      engineeringRd: parseAmount(mRd, existing?.costs.engineeringRd ?? 0),
      salesMarketing: parseAmount(mSm, existing?.costs.salesMarketing ?? 0),
      generalAdmin: parseAmount(mGa, existing?.costs.generalAdmin ?? 0),
      facilitiesIt: parseAmount(mFit, existing?.costs.facilitiesIt ?? 0),
      depreciationAmort: parseAmount(mDa, existing?.costs.depreciationAmort ?? 0),
    };

    const row: WeeklySegmentRow = {
      weekId: mWeek,
      weekIndex: weekMeta.weekIndex,
      dateRange: weekMeta.dateRange,
      shortDate: weekMeta.shortDate,
      quarterLabel: weekMeta.quarterLabel,
      businessUnit: mBu,
      region: mRegion,
      revenue: rev,
      budgetRevenue: budRev,
      forecastRevenue: Math.round((rev + budRev) / 2),
      revenueMix: {
        newLogo,
        expansion,
        renewal: rev - newLogo - expansion - churn,
        churn,
      },
      costs,
      budgetCosts: existing?.budgetCosts ?? {...costs},
      forecastCosts: existing?.forecastCosts ?? {...costs},
      headcount: existing?.headcount ?? 50,
      activeAccounts: existing?.activeAccounts ?? 80,
      newCustomers: existing?.newCustomers ?? 4,
      cacSpend: Math.round(costs.salesMarketing * 0.62),
      pipelineValue: existing?.pipelineValue ?? Math.round(rev * 3.1),
      targetMarginPct: existing?.targetMarginPct ?? 68,
    };

    onImportRows([row]);
    setManualSuccess(`Saved INR figures for ${mWeek} · ${mBu} · ${mRegion}.`);
  };

  const tabMeta: Array<{id: UploadTab; label: string}> = [
    {id: 'revenue', label: 'Revenue CSV'},
    {id: 'cost', label: 'Cost & OpEx CSV'},
    {id: 'combined', label: 'Combined CSV'},
    {id: 'manual', label: 'Manual Entry (₹)'},
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print" role="dialog" aria-modal="true" aria-label="Upload Revenue & Cost Data">
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40"
        aria-label="Close upload modal"
      />
      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] bg-white rounded-xl border border-slate-200 shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Upload Revenue & Cost Data</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All values are processed in Indian Rupees (INR ₹) and reconciled immediately across all reports.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 bg-slate-50/70 flex items-center gap-1 overflow-x-auto">
          {tabMeta.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setPreview(null);
                setError(null);
                setManualSuccess(null);
              }}
              className={`px-3.5 py-2 text-xs font-medium rounded-t-md border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'border-[#1e3a5f] text-[#1e3a5f] bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto mis-scroll p-6 space-y-4">
          {tab !== 'manual' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  {tab === 'revenue' && 'Updates weekly Revenue, Budget Revenue, and optional New Logo / Expansion / Renewal / Churn mix.'}
                  {tab === 'cost' && 'Updates weekly COGS & OpEx lines without overwriting existing Revenue figures.'}
                  {tab === 'combined' && 'Updates both weekly Revenue and Cost & OpEx ledger columns in a single upload.'}
                </span>
                <button
                  type="button"
                  onClick={() => downloadTemplate(tab)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#1e3a5f] border border-slate-200 rounded-md hover:bg-navy-50 cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Download {tab} template
                </button>
              </div>

              {/* Drop zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className={`border-2 border-dashed rounded-lg p-7 text-center transition-colors ${
                  dragging
                    ? 'border-[#1e3a5f] bg-navy-50/60'
                    : 'border-slate-300 bg-slate-50/50 hover:border-slate-400'
                }`}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                />
                <Upload className="w-6 h-6 mx-auto text-slate-400 mb-2" />
                <div className="text-sm font-medium text-slate-900">
                  Drop your {tab} CSV file here
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Enter monetary values in INR (₹). Comma-formatted numbers and ₹ symbols are accepted.
                </p>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1e3a5f] rounded-md hover:bg-[#132540] cursor-pointer"
                >
                  Browse CSV File
                </button>
              </div>

              {error && (
                <div className="flex items-start gap-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md px-3 py-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {preview && (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-4 py-3 bg-emerald-50/80 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      <span>
                        Ready to import {preview.rows.length} row{preview.rows.length === 1 ? '' : 's'}
                        {preview.skipped > 0 ? ` (${preview.skipped} unmatched skipped)` : ''}
                      </span>
                    </div>
                    <div className="text-xs font-num text-emerald-900">
                      Rev {formatMoney(preview.totalRevenue, 'INR', 'CR')} · Cost {formatMoney(preview.totalCost, 'INR', 'CR')}
                    </div>
                  </div>
                  <div className="max-h-48 overflow-y-auto mis-scroll">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                          <th className="text-left px-3 py-2">Week</th>
                          <th className="text-left px-3 py-2">Business Unit</th>
                          <th className="text-left px-3 py-2">Region</th>
                          <th className="text-right px-3 py-2">Revenue (₹)</th>
                          <th className="text-right px-3 py-2">Total Cost (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {preview.rows.slice(0, 10).map((r, i) => {
                          const totCost =
                            r.costs.hostingCloud +
                            r.costs.deliveryPayroll +
                            r.costs.thirdPartyLicensing +
                            r.costs.customerSupport +
                            r.costs.engineeringRd +
                            r.costs.salesMarketing +
                            r.costs.generalAdmin +
                            r.costs.facilitiesIt;
                          return (
                            <tr key={`${r.weekId}-${r.businessUnit}-${r.region}-${i}`}>
                              <td className="px-3 py-1.5 font-num text-slate-900">{r.weekId}</td>
                              <td className="px-3 py-1.5 text-slate-700">{r.businessUnit}</td>
                              <td className="px-3 py-1.5 text-slate-600">{r.region}</td>
                              <td className="px-3 py-1.5 text-right font-num text-slate-900">
                                {formatMoney(r.revenue, 'INR', 'L')}
                              </td>
                              <td className="px-3 py-1.5 text-right font-num text-slate-700">
                                {formatMoney(totCost, 'INR', 'L')}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPreview(null)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmImport}
                      className="px-4 py-1.5 text-xs font-medium text-white bg-[#1e3a5f] rounded-md hover:bg-[#132540] cursor-pointer"
                    >
                      Confirm & Apply to Reports
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Week</label>
                  <select
                    value={mWeek}
                    onChange={(e) => setMWeek(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-md px-2.5 py-2 bg-white font-num"
                  >
                    {[...WEEKS].reverse().map((w) => (
                      <option key={w.weekId} value={w.weekId}>
                        {w.weekId} · {w.shortDate}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Business Unit</label>
                  <select
                    value={mBu}
                    onChange={(e) => setMBu(e.target.value as BusinessUnit)}
                    className="w-full text-xs border border-slate-300 rounded-md px-2.5 py-2 bg-white"
                  >
                    {BUSINESS_UNITS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Region</label>
                  <select
                    value={mRegion}
                    onChange={(e) => setMRegion(e.target.value as Region)}
                    className="w-full text-xs border border-slate-300 rounded-md px-2.5 py-2 bg-white"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Leave any blank field unchanged from existing record.</span>
                <button
                  type="button"
                  onClick={handleLoadCurrentIntoManual}
                  className="text-xs font-medium text-[#1e3a5f] hover:underline cursor-pointer"
                >
                  Load current INR values
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Revenue Actual (₹)</label>
                  <input
                    type="text"
                    value={mRevenue}
                    onChange={(e) => setMRevenue(e.target.value)}
                    placeholder="e.g. 55000000"
                    className="w-full text-xs font-num border border-slate-300 rounded-md px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Budget Revenue (₹)</label>
                  <input
                    type="text"
                    value={mBudgetRev}
                    onChange={(e) => setMBudgetRev(e.target.value)}
                    placeholder="e.g. 52000000"
                    className="w-full text-xs font-num border border-slate-300 rounded-md px-2.5 py-2"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-700 mb-2">COGS & OpEx Accounts (₹)</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    {label: 'Hosting & Cloud', val: mHosting, set: setMHosting},
                    {label: 'Delivery Payroll', val: mPayroll, set: setMPayroll},
                    {label: '3rd-Party Licensing', val: mLicensing, set: setMLicensing},
                    {label: 'Customer Support', val: mSupport, set: setMSupport},
                    {label: 'Engineering & R&D', val: mRd, set: setMRd},
                    {label: 'Sales & Marketing', val: mSm, set: setMSm},
                    {label: 'General & Admin', val: mGa, set: setMGa},
                    {label: 'Facilities & IT', val: mFit, set: setMFit},
                    {label: 'D&A', val: mDa, set: setMDa},
                  ].map((field) => (
                    <div key={field.label}>
                      <label className="block text-[11px] text-slate-500 mb-1">{field.label}</label>
                      <input
                        type="text"
                        value={field.val}
                        onChange={(e) => field.set(e.target.value)}
                        placeholder="₹ amount"
                        className="w-full text-xs font-num border border-slate-300 rounded px-2 py-1.5"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {manualSuccess && (
                <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>{manualSuccess}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1e3a5f] rounded-md hover:bg-[#132540] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Save Weekly Entry
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
