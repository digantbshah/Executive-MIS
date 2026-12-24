import React, {useMemo} from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ComputedFinancials,
  CurrencyCode,
  DisplayScale,
  DrillDownTarget,
  WeeklySegmentRow,
} from '../../types/mis';
import {
  BUSINESS_UNITS,
  REGIONS,
  WEEKS,
  aggregateRows,
  formatMoney,
  formatPct,
  pctDelta,
} from '../../data/weeklyMisData';
import {KpiCard} from '../KpiCard';

interface UnitEconomicsReportProps {
  currentAgg: ComputedFinancials;
  priorAgg: ComputedFinancials;
  weekRows: WeeklySegmentRow[];
  filteredAllWeeksRows: WeeklySegmentRow[];
  selectedWeekId: string;
  currency: CurrencyCode;
  scale: DisplayScale;
  onDrillDown: (target: DrillDownTarget) => void;
}

export const UnitEconomicsReport: React.FC<UnitEconomicsReportProps> = ({
  currentAgg,
  priorAgg,
  weekRows,
  filteredAllWeeksRows,
  selectedWeekId,
  currency,
  scale,
  onDrillDown,
}) => {
  const revPerEmpAnnual =
    (currentAgg.revenue * 52) / Math.max(currentAgg.headcount, 1);
  const cacPerNewCust =
    currentAgg.cacSpend / Math.max(currentAgg.newCustomers, 1);
  const arpaWeekly = currentAgg.revenue / Math.max(currentAgg.activeAccounts, 1);
  const monthlyGpPerAccount = (arpaWeekly * 4.33 * currentAgg.grossMarginPct) / 100;
  const cacPaybackMonths =
    monthlyGpPerAccount > 0 ? cacPerNewCust / monthlyGpPerAccount : 0;
  const cloudPctRev =
    currentAgg.revenue > 0 ? (currentAgg.costs.hostingCloud / currentAgg.revenue) * 100 : 0;

  // Rule of 40 trend (annualized WoW growth smoothed + EBITDA %)
  const efficiencyTrend = useMemo(() => {
    return WEEKS.map((w, idx) => {
      const agg = aggregateRows(filteredAllWeeksRows.filter((r) => r.weekId === w.weekId));
      const baseIdx = Math.max(0, idx - 4);
      const baseAgg = aggregateRows(
        filteredAllWeeksRows.filter((r) => r.weekId === WEEKS[baseIdx].weekId)
      );
      const weeksGap = Math.max(idx - baseIdx, 1);
      const growthAnnualized =
        idx === 0 ? 22 : Math.max(-10, Math.min(60, pctDelta(agg.revenue, baseAgg.revenue) * (52 / weeksGap / 2.2)));
      const ruleOf40 = growthAnnualized + agg.ebitdaMarginPct;
      return {
        week: w.weekId,
        ruleOf40: Number(ruleOf40.toFixed(1)),
        ebitdaMargin: Number(agg.ebitdaMarginPct.toFixed(1)),
        cloudShare: Number(((agg.costs.hostingCloud / Math.max(agg.revenue, 1)) * 100).toFixed(1)),
      };
    });
  }, [filteredAllWeeksRows]);

  // BU × Region Contribution Margin % Matrix
  const heatmapData = useMemo(() => {
    return BUSINESS_UNITS.map((bu) => {
      const cells = REGIONS.map((region) => {
        const rows = weekRows.filter((r) => r.businessUnit === bu && r.region === region);
        const agg = aggregateRows(rows);
        return {
          region,
          revenue: agg.revenue,
          ebitda: agg.ebitda,
          ebitdaMargin: agg.ebitdaMarginPct,
          grossMargin: agg.grossMarginPct,
          hasData: rows.length > 0,
        };
      });
      const buAgg = aggregateRows(weekRows.filter((r) => r.businessUnit === bu));
      return {bu, cells, buMargin: buAgg.ebitdaMarginPct};
    });
  }, [weekRows]);

  const cellStyle = (margin: number, hasData: boolean) => {
    if (!hasData) return 'bg-slate-50 text-slate-400';
    if (margin >= 28) return 'bg-emerald-50 text-emerald-900';
    if (margin >= 18) return 'bg-sky-50 text-sky-900';
    if (margin >= 10) return 'bg-amber-50 text-amber-900';
    return 'bg-red-50 text-red-900';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 print-avoid-break">
        <KpiCard
          label="Annualized Revenue / FTE"
          value={formatMoney(revPerEmpAnnual, currency, scale === 'EXACT' ? 'L' : scale)}
          actualValue={revPerEmpAnnual}
          referenceValue={(priorAgg.revenue * 52) / Math.max(priorAgg.headcount, 1)}
          higherIsBetter={true}
          subLabel="prior week"
          currency={currency}
          scale={scale === 'EXACT' ? 'L' : scale}
        />
        <KpiCard
          label="Blended CAC / New Logo"
          value={formatMoney(cacPerNewCust, currency, 'EXACT')}
          subLabel={`${currentAgg.newCustomers} new logos · ${cacPaybackMonths.toFixed(1)} mo payback`}
        />
        <KpiCard
          label="Weekly ARPA"
          value={formatMoney(arpaWeekly, currency, 'EXACT')}
          subLabel={`${currentAgg.activeAccounts.toLocaleString()} active accounts`}
        />
        <KpiCard
          label="Cloud Infra % of Revenue"
          value={formatPct(cloudPctRev)}
          actualValue={cloudPctRev}
          referenceValue={
            currentAgg.budgetRevenue > 0
              ? (currentAgg.budgetCosts.hostingCloud / currentAgg.budgetRevenue) * 100
              : 0
          }
          higherIsBetter={false}
          isMarginPoints={true}
          subLabel="budget"
        />
      </div>

      {/* Rule of 40 & Infra Efficiency Chart */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 print-avoid-break">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Efficiency Benchmarks — Rule of 40 & Cloud Ratio</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              12-week trajectory tracking blended growth + EBITDA margin against the 40% benchmark
            </p>
          </div>
          <span className="text-xs font-num text-slate-500">Target ≥ 40%</span>
        </div>
        <div className="h-[255px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={efficiencyTrend} margin={{top: 8, right: 16, left: 0, bottom: 4}}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="week"
                tick={{fill: '#475569', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace'}}
                axisLine={{stroke: '#cbd5e1'}}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `${v}%`}
                tick={{fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace'}}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <ReferenceLine y={40} stroke="#15803d" strokeDasharray="4 4" strokeWidth={1.25} />
              <Tooltip
                formatter={(v: unknown, name: unknown) => [`${Number(v).toFixed(1)}%`, String(name)]}
                contentStyle={{borderColor: '#e2e8f0', borderRadius: 6, fontSize: 12}}
              />
              <Legend wrapperStyle={{fontSize: 12}} />
              <Line type="monotone" dataKey="ruleOf40" name="Rule of 40 Score" stroke="#1e3a5f" strokeWidth={2.2} dot={{r: 3}} isAnimationActive={false} />
              <Line type="monotone" dataKey="ebitdaMargin" name="EBITDA Margin %" stroke="#15803d" strokeWidth={2} dot={{r: 2.5}} isAnimationActive={false} />
              <Line type="monotone" dataKey="cloudShare" name="Cloud Infra % Rev" stroke="#b45309" strokeWidth={1.75} dot={{r: 2}} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Contribution Margin Heatmap: BU × Region */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-avoid-break">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">EBITDA Margin Heatmap — Business Unit × Region ({selectedWeekId})</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              High ≥28% · Healthy 18–27% · Watch 10–17% · Pressure &lt;10%
            </p>
          </div>
        </div>
        <div className="overflow-x-auto mis-scroll">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="text-left px-5 py-3 min-w-[180px]">Business Unit</th>
                {REGIONS.map((reg) => (
                  <th key={reg} className="text-right px-4 py-3 min-w-[140px]">
                    {reg}
                  </th>
                ))}
                <th className="text-right px-5 py-3 min-w-[120px]">BU Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {heatmapData.map((row) => (
                <tr key={row.bu}>
                  <td className="px-5 py-3.5 font-medium text-slate-900 bg-white">
                    <button
                      type="button"
                      onClick={() =>
                        onDrillDown({
                          type: 'bu',
                          label: row.bu,
                          subtitle: 'Business Unit Efficiency',
                        })
                      }
                      className="hover:underline text-left cursor-pointer"
                    >
                      {row.bu}
                    </button>
                  </td>
                  {row.cells.map((c) => (
                    <td
                      key={c.region}
                      className={`px-4 py-3.5 text-right border-l border-white font-num ${cellStyle(c.ebitdaMargin, c.hasData)}`}
                    >
                      {c.hasData ? (
                        <div>
                          <div className="font-semibold text-sm">{formatPct(c.ebitdaMargin)}</div>
                          <div className="text-[11px] opacity-80">
                            {formatMoney(c.ebitda, currency, scale)} · GM {formatPct(c.grossMargin, false, 0)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs font-sans">Filtered</span>
                      )}
                    </td>
                  ))}
                  <td className="px-5 py-3.5 text-right font-num font-semibold text-slate-900 bg-slate-50/70 border-l border-slate-200">
                    {formatPct(row.buMargin)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
