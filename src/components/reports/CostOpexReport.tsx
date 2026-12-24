import React, {useMemo, useState} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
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
  COST_LINES,
  WEEKS,
  aggregateRows,
  formatAxisMoney,
  formatMoney,
  formatPct,
  pctDelta,
} from '../../data/weeklyMisData';
import {KpiCard} from '../KpiCard';
import {VarianceLabel} from '../VarianceLabel';

interface CostOpexReportProps {
  currentAgg: ComputedFinancials;
  priorAgg: ComputedFinancials;
  filteredAllWeeksRows: WeeklySegmentRow[];
  selectedWeekId: string;
  currency: CurrencyCode;
  scale: DisplayScale;
  onDrillDown: (target: DrillDownTarget) => void;
}

export const CostOpexReport: React.FC<CostOpexReportProps> = ({
  currentAgg,
  priorAgg,
  filteredAllWeeksRows,
  selectedWeekId,
  currency,
  scale,
  onDrillDown,
}) => {
  const [groupFilter, setGroupFilter] = useState<'ALL' | 'COGS' | 'OpEx'>('ALL');

  const costTrendSeries = useMemo(() => {
    return WEEKS.map((w) => {
      const agg = aggregateRows(filteredAllWeeksRows.filter((r) => r.weekId === w.weekId));
      return {
        week: w.weekId,
        cogs: agg.totalCogs,
        rd: agg.costs.engineeringRd,
        sm: agg.costs.salesMarketing,
        gaFit: agg.costs.generalAdmin + agg.costs.facilitiesIt,
        budgetTotal: agg.budgetTotalCost,
      };
    });
  }, [filteredAllWeeksRows]);

  const ledgerRows = useMemo(() => {
    return COST_LINES.filter((c) => c.group !== 'D&A')
      .filter((c) => groupFilter === 'ALL' || c.group === groupFilter)
      .map((line) => {
        const actual = currentAgg.costs[line.key];
        const budget = currentAgg.budgetCosts[line.key];
        const prior = priorAgg.costs[line.key];
        const forecast = currentAgg.forecastCosts[line.key];
        const variance = actual - budget;
        const revShare = currentAgg.revenue > 0 ? (actual / currentAgg.revenue) * 100 : 0;
        return {
          ...line,
          actual,
          budget,
          prior,
          forecast,
          variance,
          varPct: pctDelta(actual, budget),
          revShare,
        };
      })
      .sort((a, b) => Math.abs(b.variance) - Math.abs(a.variance));
  }, [currentAgg, priorAgg, groupFilter]);

  const fixedVsVariable = useMemo(() => {
    let variable = 0;
    let fixed = 0;
    COST_LINES.filter((c) => c.group !== 'D&A').forEach((line) => {
      if (line.isVariable) variable += currentAgg.costs[line.key];
      else fixed += currentAgg.costs[line.key];
    });
    return {variable, fixed, total: variable + fixed};
  }, [currentAgg]);

  const formatAxis = (val: number) => formatAxisMoney(val, currency);

  const budgetVarBars = ledgerRows.map((r) => ({
    name: r.label.replace(' & ', ' / '),
    variance: r.variance,
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 print-avoid-break">
        <KpiCard
          label="Total COGS"
          value={formatMoney(currentAgg.totalCogs, currency, scale)}
          actualValue={currentAgg.totalCogs}
          referenceValue={currentAgg.budgetTotalCogs}
          higherIsBetter={false}
          subLabel="budget"
          currency={currency}
          scale={scale}
        />
        <KpiCard
          label="Total OpEx"
          value={formatMoney(currentAgg.totalOpex, currency, scale)}
          actualValue={currentAgg.totalOpex}
          referenceValue={currentAgg.budgetTotalOpex}
          higherIsBetter={false}
          subLabel="budget"
          currency={currency}
          scale={scale}
        />
        <KpiCard
          label="Variable Cost Share"
          value={formatPct((fixedVsVariable.variable / Math.max(fixedVsVariable.total, 1)) * 100)}
          subLabel={`${formatMoney(fixedVsVariable.variable, currency, scale)} var · ${formatMoney(fixedVsVariable.fixed, currency, scale)} fixed`}
        />
        <KpiCard
          label="Cost per Employee / Wk"
          value={formatMoney(currentAgg.totalCost / Math.max(currentAgg.headcount, 1), currency, 'EXACT')}
          subLabel={`${currentAgg.headcount.toLocaleString()} active FTEs`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 print-avoid-break">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">12-Week Cost Composition Trend</h2>
            <p className="text-xs text-slate-500 mt-0.5">Direct COGS versus Operating Expense buckets (W41–W52 FY26)</p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costTrendSeries} margin={{top: 8, right: 12, left: 4, bottom: 4}}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="week"
                  tick={{fill: '#475569', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace'}}
                  axisLine={{stroke: '#cbd5e1'}}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatAxis}
                  tick={{fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace'}}
                  axisLine={false}
                  tickLine={false}
                  width={64}
                />
                <Tooltip
                  content={({active, payload, label}) => {
                    if (!active || !payload?.length) return null;
                    const tot = payload.reduce((s, p) => s + Number(p.value || 0), 0);
                    return (
                      <div className="bg-white border border-slate-200 rounded-md shadow-sm px-3 py-2 text-xs space-y-1">
                        <div className="font-semibold text-slate-900 pb-1 border-b border-slate-100">
                          {label} · Total {formatMoney(tot, currency, scale)}
                        </div>
                        {payload.map((p, idx) => (
                          <div key={String(p.dataKey ?? idx)} className="flex justify-between gap-5 font-num">
                            <span className="font-sans text-slate-600">{p.name}</span>
                            <span className="text-slate-900">{formatMoney(Number(p.value), currency, scale)}</span>
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{fontSize: 12, paddingTop: 8}} />
                <Bar dataKey="cogs" name="Direct COGS" stackId="cost" fill="#1e3a5f" maxBarSize={30} isAnimationActive={false} />
                <Bar dataKey="sm" name="Sales & Mktg" stackId="cost" fill="#3b6ca8" maxBarSize={30} isAnimationActive={false} />
                <Bar dataKey="rd" name="Eng & R&D" stackId="cost" fill="#64748b" maxBarSize={30} isAnimationActive={false} />
                <Bar dataKey="gaFit" name="G&A / IT" stackId="cost" fill="#cbd5e1" maxBarSize={30} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Cost Variance vs Budget ({selectedWeekId})</h2>
            <p className="text-xs text-slate-500 mt-0.5">Positive bars indicate overspend (Unfav); negative indicate savings (Fav)</p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetVarBars} layout="vertical" margin={{top: 4, right: 20, left: 4, bottom: 4}}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  tickFormatter={formatAxis}
                  tick={{fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace'}}
                  axisLine={{stroke: '#cbd5e1'}}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{fill: '#334155', fontSize: 11, fontFamily: 'Public Sans, sans-serif'}}
                  axisLine={false}
                  tickLine={false}
                  width={132}
                />
                <Tooltip
                  formatter={(v: unknown) => [formatMoney(Number(v), currency, scale, true), 'Actual - Budget']}
                  contentStyle={{borderColor: '#e2e8f0', borderRadius: 6, fontSize: 12}}
                />
                <Bar dataKey="variance" radius={[2, 2, 2, 2]} barSize={18} isAnimationActive={false}>
                  {budgetVarBars.map((b) => (
                    <Cell key={b.name} fill={b.variance > 0 ? '#b91c1c' : '#15803d'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Cost Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-avoid-break">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Department Cost Ledger ({selectedWeekId})</h2>
            <p className="text-xs text-slate-500 mt-0.5">Sorted by absolute variance impact · Click any account to inspect 12-week history</p>
          </div>
          <div className="no-print inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
            {(['ALL', 'COGS', 'OpEx'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroupFilter(g)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  groupFilter === g ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {g === 'ALL' ? 'All Costs' : g}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto mis-scroll">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="text-left px-5 py-3">Cost Account</th>
                <th className="text-left px-3 py-3">Category</th>
                <th className="text-right px-4 py-3">Actual</th>
                <th className="text-right px-4 py-3">Budget</th>
                <th className="text-right px-4 py-3">Forecast</th>
                <th className="text-right px-4 py-3">Prior Wk</th>
                <th className="text-right px-4 py-3">vs Budget</th>
                <th className="text-right px-5 py-3">% of Rev</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ledgerRows.map((row) => (
                <tr
                  key={row.key}
                  onClick={() =>
                    onDrillDown({
                      type: 'costLine',
                      label: row.label,
                      subtitle: `${row.group} · ${row.isVariable ? 'Variable Cost' : 'Fixed Cost'}`,
                    })
                  }
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3 font-medium text-slate-900">{row.label}</td>
                  <td className="px-3 py-3 text-xs text-slate-500">
                    {row.group} · {row.isVariable ? 'Variable' : 'Fixed'}
                  </td>
                  <td className="px-4 py-3 text-right font-num text-slate-900">
                    {formatMoney(row.actual, currency, scale)}
                  </td>
                  <td className="px-4 py-3 text-right font-num text-slate-600">
                    {formatMoney(row.budget, currency, scale)}
                  </td>
                  <td className="px-4 py-3 text-right font-num text-slate-600">
                    {formatMoney(row.forecast, currency, scale)}
                  </td>
                  <td className="px-4 py-3 text-right font-num text-slate-500">
                    {formatMoney(row.prior, currency, scale)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <VarianceLabel
                      actual={row.actual}
                      reference={row.budget}
                      higherIsBetter={false}
                      currency={currency}
                      scale={scale}
                    />
                  </td>
                  <td className="px-5 py-3 text-right font-num text-slate-700">{formatPct(row.revShare)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
