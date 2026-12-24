import React, {useMemo, useState} from 'react';
import {Download, FileSpreadsheet, Printer, RotateCcw, Upload} from 'lucide-react';
import {
  CurrencyCode,
  DisplayScale,
  WeeklySegmentRow,
} from '../../types/mis';
import {
  WEEKS,
  aggregateRows,
  downloadCsv,
  formatMoney,
  formatPct,
} from '../../data/weeklyMisData';
import {VarianceLabel} from '../VarianceLabel';

interface PackArchiveReportProps {
  allRows: WeeklySegmentRow[];
  selectedWeekId: string;
  currency: CurrencyCode;
  scale: DisplayScale;
  onSelectWeek: (weekId: string) => void;
  onResetDataset: () => void;
  hasCustomImport: boolean;
  onPrint: () => void;
  onOpenUpload: () => void;
}

export const PackArchiveReport: React.FC<PackArchiveReportProps> = ({
  allRows,
  selectedWeekId,
  currency,
  scale,
  onSelectWeek,
  onResetDataset,
  hasCustomImport,
  onPrint,
  onOpenUpload,
}) => {
  const [importStatus, setImportStatus] = useState<{type: 'ok' | 'error'; message: string} | null>(null);

  const archiveRows = useMemo(() => {
    return [...WEEKS].reverse().map((w) => {
      const agg = aggregateRows(allRows.filter((r) => r.weekId === w.weekId));
      return {
        ...w,
        ...agg,
      };
    });
  }, [allRows]);

  const handleDownloadTemplate = () => {
    const headers = [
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
    ];
    const sample = allRows
      .filter((r) => r.weekId === selectedWeekId)
      .slice(0, 6)
      .map((r) => [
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
      ]);
    downloadCsv(`ledgerline-mis-template-${selectedWeekId}.csv`, headers, sample);
  };

  const handleExportFullLedger = () => {
    const headers = [
      'Week',
      'Date Range',
      'Business Unit',
      'Region',
      'Revenue (INR)',
      'Budget Revenue (INR)',
      'Hosting & Cloud',
      'Delivery Payroll',
      'Third-Party Licensing',
      'Customer Support',
      'Engineering & R&D',
      'Sales & Marketing',
      'General & Admin',
      'Facilities & IT',
      'D&A',
      'Headcount',
      'Active Accounts',
    ];
    const rows = allRows.map((r) => [
      r.weekId,
      r.dateRange,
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
      r.headcount,
      r.activeAccounts,
    ]);
    downloadCsv('ledgerline-mis-full-q4-fy26.csv', headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Data Management & Export Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 print-avoid-break">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-base font-semibold text-slate-900">Upload Revenue & Cost Data (INR ₹)</h2>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Upload separate Revenue CSV or Cost & OpEx CSV files, combined sheets, or enter weekly INR figures manually with live preview before applying.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1e3a5f] rounded-md hover:bg-[#132540] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" /> Open Upload Facility
            </button>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Download Template
            </button>
            {hasCustomImport && (
              <button
                type="button"
                onClick={() => {
                  onResetDataset();
                  setImportStatus({type: 'ok', message: 'Restored baseline FY26 Q4 ledger dataset.'});
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Baseline
              </button>
            )}
          </div>
          {importStatus && (
            <div
              className={`mt-3 text-xs px-3 py-2 rounded-md border ${
                importStatus.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {importStatus.message}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-base font-semibold text-slate-900">Export Executive Pack</h2>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Generate print-ready PDF board briefings formatted in landscape orientation, or download the reconciled 12-week multi-segment ledger for offline modeling.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save as PDF
            </button>
            <button
              type="button"
              onClick={handleExportFullLedger}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" /> Export Full Q4 Ledger CSV
            </button>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            Includes all 12 weeks (W41–W52) · 4 Business Units · 4 Regions · 9 Cost Accounts (192 rows).
          </p>
        </div>
      </div>

      {/* Weekly Archive Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Weekly MIS Pack Archive (FY26 Q4)</h2>
          <p className="text-xs text-slate-500 mt-0.5">Select any week to load its complete Executive Summary, P&L, and Variance Pack</p>
        </div>
        <div className="overflow-x-auto mis-scroll">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="text-left px-5 py-3">Week</th>
                <th className="text-left px-3 py-3">Period</th>
                <th className="text-right px-4 py-3">Revenue</th>
                <th className="text-right px-4 py-3">Total Cost</th>
                <th className="text-right px-4 py-3">EBITDA</th>
                <th className="text-right px-4 py-3">EBITDA %</th>
                <th className="text-right px-4 py-3">vs Budget</th>
                <th className="text-right px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {archiveRows.map((row) => {
                const isActive = row.weekId === selectedWeekId;
                return (
                  <tr
                    key={row.weekId}
                    className={isActive ? 'bg-navy-50/70' : 'hover:bg-slate-50'}
                  >
                    <td className="px-5 py-3 font-num font-semibold text-slate-900">
                      {row.weekId}
                      {isActive && (
                        <span className="ml-2 font-sans text-[11px] font-medium text-[#1e3a5f]">
                          · Active
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600 text-xs whitespace-nowrap">{row.dateRange}</td>
                    <td className="px-4 py-3 text-right font-num text-slate-900">
                      {formatMoney(row.revenue, currency, scale)}
                    </td>
                    <td className="px-4 py-3 text-right font-num text-slate-700">
                      {formatMoney(row.totalCost, currency, scale)}
                    </td>
                    <td className="px-4 py-3 text-right font-num font-medium text-slate-900">
                      {formatMoney(row.ebitda, currency, scale)}
                    </td>
                    <td className="px-4 py-3 text-right font-num text-slate-700">
                      {formatPct(row.ebitdaMarginPct)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <VarianceLabel
                        actual={row.ebitda}
                        reference={row.budgetEbitda}
                        higherIsBetter={true}
                        currency={currency}
                        scale={scale}
                        mode="money"
                      />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectWeek(row.weekId)}
                        className={`text-xs font-medium cursor-pointer hover:underline ${
                          isActive ? 'text-slate-500' : 'text-[#1e3a5f]'
                        }`}
                      >
                        {isActive ? 'Loaded' : 'Load Pack'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
