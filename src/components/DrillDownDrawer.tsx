import React, {useMemo} from 'react';
import {X} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BusinessUnit,
  CostBreakdown,
  CurrencyCode,
  DisplayScale,
  DrillDownTarget,
  Region,
  WeeklySegmentRow,
} from '../types/mis';
import {
  COST_LINES,
  WEEKS,
  aggregateRows,
  formatAxisMoney,
  formatMoney,
  formatPct,
} from '../data/weeklyMisData';
import {VarianceLabel} from './VarianceLabel';

interface DrillDownDrawerProps {
  target: DrillDownTarget | null;
  allRows: WeeklySegmentRow[];
  selectedWeekId: string;
  currency: CurrencyCode;
  scale: DisplayScale;
  onClose: () => void;
}

export const DrillDownDrawer: React.FC<DrillDownDrawerProps> = ({
  target,
  allRows,
  selectedWeekId,
  currency,
  scale,
  onClose,
}) => {
  const scopedRows = useMemo(() => {
    if (!target) return [];
    if (target.type === 'bu') {
      return allRows.filter((r) => r.businessUnit === (target.label as BusinessUnit));
    }
    if (target.type === 'region') {
      return allRows.filter((r) => r.region === (target.label as Region));
    }
    return allRows;
  }, [target, allRows]);

  const weeklyTrend = useMemo(() => {
    if (!target) return [];
    const costLine = COST_LINES.find((c) => c.label === target.label);

    return WEEKS.map((w) => {
      const wRows = scopedRows.filter((r) => r.weekId === w.weekId);
      const agg = aggregateRows(wRows);

      if (target.type === 'costLine' && costLine) {
        const k = costLine.key as keyof CostBreakdown;
        return {
          week: w.weekId,
          actual: agg.costs[k],
          budget: agg.budgetCosts[k],
          ebitda: agg.ebitda,
        };
      }
      if (target.type === 'revenueLine') {
        const map: Record<string, number> = {
          'New Logo': agg.revenueMix.newLogo,
          Expansion: agg.revenueMix.expansion,
          Renewal: agg.revenueMix.renewal,
          Churn: Math.abs(agg.revenueMix.churn),
        };
        return {
          week: w.weekId,
          actual: map[target.label] ?? agg.revenue,
          budget: agg.budgetRevenue * 0.25,
          ebitda: agg.ebitda,
        };
      }
      return {
        week: w.weekId,
        actual: agg.revenue,
        budget: agg.budgetRevenue,
        ebitda: agg.ebitda,
      };
    });
  }, [target, scopedRows]);

  const currentWeekAgg = useMemo(() => {
    if (!target) return null;
    const rows = scopedRows.filter((r) => r.weekId === selectedWeekId);
    return aggregateRows(rows);
  }, [target, scopedRows, selectedWeekId]);

  const qtdAgg = useMemo(() => {
    if (!target) return null;
    return aggregateRows(scopedRows);
  }, [target, scopedRows]);

  if (!target || !currentWeekAgg || !qtdAgg) return null;

  const matchedCost = COST_LINES.find((c) => c.label === target.label);
  const isCost = target.type === 'costLine' && !!matchedCost;

  const formatAxis = (val: number) => formatAxisMoney(val, currency);

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-modal="true" aria-label={target.label}>
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/30 transition-opacity"
        aria-label="Close drill-down panel"
      />
      <aside className="relative z-10 w-full max-w-xl bg-white h-full border-l border-slate-200 flex flex-col shadow-xl">
        <div className="flex items-start justify-between px-6 py-5 border-b border-slate-200">
          <div>
            <div className="text-xs text-slate-500">{target.subtitle} · {selectedWeekId} FY26</div>
            <h2 className="mt-1 text-xl font-semibold text-slate-900 tracking-tight">{target.label}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto mis-scroll px-6 py-5 space-y-6">
          {/* Headline KPIs */}
          {isCost && matchedCost ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-lg p-3.5">
                <div className="text-xs text-slate-500">{selectedWeekId} Spend</div>
                <div className="mt-1 font-num text-xl font-semibold text-slate-900">
                  {formatMoney(currentWeekAgg.costs[matchedCost.key], currency, scale)}
                </div>
                <div className="mt-1.5">
                  <VarianceLabel
                    actual={currentWeekAgg.costs[matchedCost.key]}
                    reference={currentWeekAgg.budgetCosts[matchedCost.key]}
                    higherIsBetter={false}
                    currency={currency}
                    scale={scale}
                  />
                </div>
              </div>
              <div className="border border-slate-200 rounded-lg p-3.5">
                <div className="text-xs text-slate-500">QTD Total Spend</div>
                <div className="mt-1 font-num text-xl font-semibold text-slate-900">
                  {formatMoney(qtdAgg.costs[matchedCost.key], currency, scale)}
                </div>
                <div className="mt-1.5 text-xs text-slate-500 font-num">
                  {formatPct((qtdAgg.costs[matchedCost.key] / Math.max(qtdAgg.revenue, 1)) * 100)} of Revenue
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-lg p-3.5">
                <div className="text-xs text-slate-500">{selectedWeekId} Revenue</div>
                <div className="mt-1 font-num text-xl font-semibold text-slate-900">
                  {formatMoney(currentWeekAgg.revenue, currency, scale)}
                </div>
                <div className="mt-1.5">
                  <VarianceLabel
                    actual={currentWeekAgg.revenue}
                    reference={currentWeekAgg.budgetRevenue}
                    higherIsBetter={true}
                    currency={currency}
                    scale={scale}
                  />
                </div>
              </div>
              <div className="border border-slate-200 rounded-lg p-3.5">
                <div className="text-xs text-slate-500">{selectedWeekId} EBITDA</div>
                <div className="mt-1 font-num text-xl font-semibold text-slate-900">
                  {formatMoney(currentWeekAgg.ebitda, currency, scale)}
                </div>
                <div className="mt-1.5 text-xs text-slate-600 font-num">
                  {formatPct(currentWeekAgg.ebitdaMarginPct)} margin · GM {formatPct(currentWeekAgg.grossMarginPct)}
                </div>
              </div>
            </div>
          )}

          {/* 12-week trend chart */}
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">12-Week Actual vs Budget</h3>
              <span className="text-xs text-slate-500">FY26 Q4 · W41–W52</span>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyTrend} margin={{top: 8, right: 8, left: 0, bottom: 0}}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="week"
                    tick={{fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace'}}
                    axisLine={{stroke: '#cbd5e1'}}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatAxis}
                    tick={{fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace'}}
                    axisLine={false}
                    tickLine={false}
                    width={62}
                  />
                  <Tooltip
                    content={({active, payload, label}) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="bg-white border border-slate-200 rounded-md shadow-sm px-3 py-2 text-xs">
                          <div className="font-semibold text-slate-900 mb-1">{label} FY26</div>
                          {payload.map((p, idx) => (
                            <div key={String(p.dataKey ?? idx)} className="flex items-center justify-between gap-4 font-num">
                              <span className="font-sans text-slate-600">{p.name}</span>
                              <span className="font-medium text-slate-900">
                                {formatMoney(Number(p.value), currency, scale)}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="budget"
                    name="Budget"
                    stroke="#94a3b8"
                    strokeDasharray="4 4"
                    fill="transparent"
                    strokeWidth={1.75}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="actual"
                    name="Actual"
                    stroke={isCost ? '#b91c1c' : '#1e3a5f'}
                    fill={isCost ? 'rgba(185,28,28,0.08)' : 'rgba(30,58,95,0.10)'}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Weekly history ledger */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
              <h3 className="text-sm font-semibold text-slate-900">Weekly Variance History</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-medium">
                    <th className="text-left px-4 py-2.5">Week</th>
                    <th className="text-right px-3 py-2.5">Actual</th>
                    <th className="text-right px-3 py-2.5">Budget</th>
                    <th className="text-right px-4 py-2.5">Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...weeklyTrend].reverse().map((row) => (
                    <tr
                      key={row.week}
                      className={row.week === selectedWeekId ? 'bg-navy-50/70 font-medium' : 'hover:bg-slate-50'}
                    >
                      <td className="px-4 py-2 font-num text-slate-900">{row.week}</td>
                      <td className="px-3 py-2 text-right font-num text-slate-900">
                        {formatMoney(row.actual, currency, scale)}
                      </td>
                      <td className="px-3 py-2 text-right font-num text-slate-500">
                        {formatMoney(row.budget, currency, scale)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <VarianceLabel
                          actual={row.actual}
                          reference={row.budget}
                          higherIsBetter={!isCost}
                          currency={currency}
                          scale={scale}
                          mode="money"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
