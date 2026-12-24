import React, {useMemo, useState} from 'react';
import {ChevronDown, ChevronRight} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ComputedFinancials,
  CurrencyCode,
  DisplayScale,
  WeeklySegmentRow,
} from '../../types/mis';
import {
  COST_LINES,
  WEEKS,
  aggregateRows,
  formatMoney,
  formatPct,
  pctDelta,
} from '../../data/weeklyMisData';
import {VarianceLabel} from '../VarianceLabel';

interface PnlStatementReportProps {
  currentAgg: ComputedFinancials;
  priorAgg: ComputedFinancials;
  qtdAgg: ComputedFinancials;
  filteredAllWeeksRows: WeeklySegmentRow[];
  selectedWeekId: string;
  currency: CurrencyCode;
  scale: DisplayScale;
}

interface PnlLine {
  id: string;
  label: string;
  level: 'group' | 'sub' | 'total';
  higherIsBetter: boolean;
  actual: number;
  prior: number;
  budget: number;
  qtd: number;
  expandGroup?: 'rev' | 'cogs' | 'opex';
  parentGroup?: 'rev' | 'cogs' | 'opex';
}

export const PnlStatementReport: React.FC<PnlStatementReportProps> = ({
  currentAgg,
  priorAgg,
  qtdAgg,
  filteredAllWeeksRows,
  selectedWeekId,
  currency,
  scale,
}) => {
  const [expanded, setExpanded] = useState<Record<'rev' | 'cogs' | 'opex', boolean>>({
    rev: true,
    cogs: true,
    opex: true,
  });

  const toggle = (g: 'rev' | 'cogs' | 'opex') => {
    setExpanded((prev) => ({...prev, [g]: !prev[g]}));
  };

  const lines: PnlLine[] = useMemo(() => {
    const out: PnlLine[] = [
      {
        id: 'rev-total',
        label: 'Net Revenue',
        level: 'group',
        higherIsBetter: true,
        actual: currentAgg.revenue,
        prior: priorAgg.revenue,
        budget: currentAgg.budgetRevenue,
        qtd: qtdAgg.revenue,
        expandGroup: 'rev',
      },
      {
        id: 'rev-new',
        label: 'New Logo Revenue',
        level: 'sub',
        higherIsBetter: true,
        actual: currentAgg.revenueMix.newLogo,
        prior: priorAgg.revenueMix.newLogo,
        budget: currentAgg.budgetRevenue * 0.21,
        qtd: qtdAgg.revenueMix.newLogo,
        parentGroup: 'rev',
      },
      {
        id: 'rev-exp',
        label: 'Expansion Revenue',
        level: 'sub',
        higherIsBetter: true,
        actual: currentAgg.revenueMix.expansion,
        prior: priorAgg.revenueMix.expansion,
        budget: currentAgg.budgetRevenue * 0.24,
        qtd: qtdAgg.revenueMix.expansion,
        parentGroup: 'rev',
      },
      {
        id: 'rev-ren',
        label: 'Renewal Revenue',
        level: 'sub',
        higherIsBetter: true,
        actual: currentAgg.revenueMix.renewal,
        prior: priorAgg.revenueMix.renewal,
        budget: currentAgg.budgetRevenue * 0.60,
        qtd: qtdAgg.revenueMix.renewal,
        parentGroup: 'rev',
      },
      {
        id: 'rev-churn',
        label: 'Churn & Contraction',
        level: 'sub',
        higherIsBetter: true,
        actual: currentAgg.revenueMix.churn,
        prior: priorAgg.revenueMix.churn,
        budget: -currentAgg.budgetRevenue * 0.05,
        qtd: qtdAgg.revenueMix.churn,
        parentGroup: 'rev',
      },
      {
        id: 'cogs-total',
        label: 'Cost of Goods Sold (COGS)',
        level: 'group',
        higherIsBetter: false,
        actual: currentAgg.totalCogs,
        prior: priorAgg.totalCogs,
        budget: currentAgg.budgetTotalCogs,
        qtd: qtdAgg.totalCogs,
        expandGroup: 'cogs',
      },
      ...COST_LINES.filter((c) => c.group === 'COGS').map((c) => ({
        id: `cogs-${c.key}`,
        label: c.label,
        level: 'sub' as const,
        higherIsBetter: false,
        actual: currentAgg.costs[c.key],
        prior: priorAgg.costs[c.key],
        budget: currentAgg.budgetCosts[c.key],
        qtd: qtdAgg.costs[c.key],
        parentGroup: 'cogs' as const,
      })),
      {
        id: 'gp-total',
        label: 'Gross Profit',
        level: 'total',
        higherIsBetter: true,
        actual: currentAgg.grossProfit,
        prior: priorAgg.grossProfit,
        budget: currentAgg.budgetGrossProfit,
        qtd: qtdAgg.grossProfit,
      },
      {
        id: 'opex-total',
        label: 'Operating Expenses (OpEx)',
        level: 'group',
        higherIsBetter: false,
        actual: currentAgg.totalOpex,
        prior: priorAgg.totalOpex,
        budget: currentAgg.budgetTotalOpex,
        qtd: qtdAgg.totalOpex,
        expandGroup: 'opex',
      },
      ...COST_LINES.filter((c) => c.group === 'OpEx').map((c) => ({
        id: `opex-${c.key}`,
        label: c.label,
        level: 'sub' as const,
        higherIsBetter: false,
        actual: currentAgg.costs[c.key],
        prior: priorAgg.costs[c.key],
        budget: currentAgg.budgetCosts[c.key],
        qtd: qtdAgg.costs[c.key],
        parentGroup: 'opex' as const,
      })),
      {
        id: 'ebitda-total',
        label: 'EBITDA',
        level: 'total',
        higherIsBetter: true,
        actual: currentAgg.ebitda,
        prior: priorAgg.ebitda,
        budget: currentAgg.budgetEbitda,
        qtd: qtdAgg.ebitda,
      },
      {
        id: 'da-line',
        label: 'Depreciation & Amortization',
        level: 'sub',
        higherIsBetter: false,
        actual: currentAgg.costs.depreciationAmort,
        prior: priorAgg.costs.depreciationAmort,
        budget: currentAgg.budgetCosts.depreciationAmort,
        qtd: qtdAgg.costs.depreciationAmort,
      },
      {
        id: 'ebit-total',
        label: 'Operating Income (EBIT)',
        level: 'total',
        higherIsBetter: true,
        actual: currentAgg.ebit,
        prior: priorAgg.ebit,
        budget: currentAgg.budgetEbit,
        qtd: qtdAgg.ebit,
      },
    ];
    return out;
  }, [currentAgg, priorAgg, qtdAgg]);

  const marginTrend = useMemo(() => {
    return WEEKS.map((w) => {
      const agg = aggregateRows(filteredAllWeeksRows.filter((r) => r.weekId === w.weekId));
      return {
        week: w.weekId,
        grossMargin: Number(agg.grossMarginPct.toFixed(1)),
        ebitdaMargin: Number(agg.ebitdaMarginPct.toFixed(1)),
        ebitMargin: Number(((agg.ebit / Math.max(agg.revenue, 1)) * 100).toFixed(1)),
      };
    });
  }, [filteredAllWeeksRows]);

  const visibleLines = lines.filter((l) => !l.parentGroup || expanded[l.parentGroup]);

  return (
    <div className="space-y-6">
      {/* Margin Progression Chart */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 print-avoid-break">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">12-Week Margin % Progression</h2>
            <p className="text-xs text-slate-500 mt-0.5">Gross Margin, EBITDA Margin, and EBIT Margin across FY26 Q4</p>
          </div>
          <div className="text-xs text-slate-600 font-num">
            {selectedWeekId}: GM {formatPct(currentAgg.grossMarginPct)} · EBITDA {formatPct(currentAgg.ebitdaMarginPct)} · EBIT{' '}
            {formatPct((currentAgg.ebit / Math.max(currentAgg.revenue, 1)) * 100)}
          </div>
        </div>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={marginTrend} margin={{top: 8, right: 16, left: 0, bottom: 4}}>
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
                domain={[0, 80]}
              />
              <Tooltip
                formatter={(v: unknown, name: unknown) => [`${Number(v).toFixed(1)}%`, String(name)]}
                contentStyle={{borderColor: '#e2e8f0', borderRadius: 6, fontSize: 12}}
              />
              <Legend wrapperStyle={{fontSize: 12}} />
              <Line type="monotone" dataKey="grossMargin" name="Gross Margin %" stroke="#1e3a5f" strokeWidth={2} dot={{r: 2.5}} isAnimationActive={false} />
              <Line type="monotone" dataKey="ebitdaMargin" name="EBITDA Margin %" stroke="#15803d" strokeWidth={2} dot={{r: 2.5}} isAnimationActive={false} />
              <Line type="monotone" dataKey="ebitMargin" name="EBIT Margin %" stroke="#64748b" strokeWidth={1.75} strokeDasharray="4 4" dot={{r: 2}} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Full Structured P&L Statement */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Weekly Income Statement (P&L)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Expand or collapse account groups · Figures in {currency} (
              {scale === 'EXACT'
                ? 'exact units'
                : currency === 'INR'
                ? scale === 'CR'
                  ? 'in Crores'
                  : 'in Lakhs'
                : scale === 'CR'
                ? 'in Millions'
                : 'in Thousands'}
              )
            </p>
          </div>
          <div className="no-print flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setExpanded({rev: true, cogs: true, opex: true})}
              className="px-2.5 py-1 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={() => setExpanded({rev: false, cogs: false, opex: false})}
              className="px-2.5 py-1 border border-slate-200 rounded text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Summary Only
            </button>
          </div>
        </div>
        <div className="overflow-x-auto mis-scroll">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="text-left px-5 py-3 min-w-[240px]">Line Item</th>
                <th className="text-right px-4 py-3">{selectedWeekId} Actual</th>
                <th className="text-right px-4 py-3">Prior Wk</th>
                <th className="text-right px-4 py-3">WoW %</th>
                <th className="text-right px-4 py-3">Budget</th>
                <th className="text-right px-4 py-3">Var vs Budget</th>
                <th className="text-right px-4 py-3">% of Rev</th>
                <th className="text-right px-5 py-3">QTD Cumul.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleLines.map((line) => {
                const isTotal = line.level === 'total';
                const isGroup = line.level === 'group';
                const wowPct = pctDelta(line.actual, line.prior);
                const revPct = currentAgg.revenue > 0 ? (line.actual / currentAgg.revenue) * 100 : 0;

                return (
                  <tr
                    key={line.id}
                    className={
                      isTotal
                        ? 'bg-navy-50/70 border-t border-slate-200 font-semibold'
                        : isGroup
                        ? 'bg-slate-50/40 font-medium'
                        : 'hover:bg-slate-50/60'
                    }
                  >
                    <td className={`px-5 py-2.5 ${line.parentGroup ? 'pl-11 text-slate-600' : 'text-slate-900'}`}>
                      {line.expandGroup ? (
                        <button
                          type="button"
                          onClick={() => toggle(line.expandGroup!)}
                          className="inline-flex items-center gap-1.5 text-left hover:text-[#1e3a5f] cursor-pointer"
                        >
                          {expanded[line.expandGroup] ? (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          )}
                          <span>{line.label}</span>
                        </button>
                      ) : (
                        <span>{line.label}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-num text-slate-900">
                      {formatMoney(line.actual, currency, scale)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-num text-slate-500">
                      {formatMoney(line.prior, currency, scale)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-num text-xs text-slate-600">
                      {formatPct(wowPct, true)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-num text-slate-600">
                      {formatMoney(line.budget, currency, scale)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <VarianceLabel
                        actual={line.actual}
                        reference={line.budget}
                        higherIsBetter={line.higherIsBetter}
                        currency={currency}
                        scale={scale}
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right font-num text-xs text-slate-600">
                      {formatPct(revPct)}
                    </td>
                    <td className="px-5 py-2.5 text-right font-num text-slate-800">
                      {formatMoney(line.qtd, currency, scale)}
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
