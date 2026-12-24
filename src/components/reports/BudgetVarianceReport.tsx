import React, {useMemo, useState} from 'react';
import {Check, Edit2} from 'lucide-react';
import {
  ComputedFinancials,
  CurrencyCode,
  DisplayScale,
  VarianceAnnotation,
  WeeklySegmentRow,
} from '../../types/mis';
import {
  BUSINESS_UNITS,
  COST_LINES,
  WEEKS,
  aggregateRows,
  formatMoney,
  formatPct,
  pctDelta,
} from '../../data/weeklyMisData';
import {KpiCard} from '../KpiCard';
import {VarianceLabel} from '../VarianceLabel';
import {WaterfallChart, WaterfallStep} from '../WaterfallChart';

interface BudgetVarianceReportProps {
  currentAgg: ComputedFinancials;
  weekRows: WeeklySegmentRow[];
  filteredAllWeeksRows: WeeklySegmentRow[];
  selectedWeekId: string;
  currency: CurrencyCode;
  scale: DisplayScale;
  annotations: Record<string, VarianceAnnotation>;
  onSaveAnnotation: (ann: VarianceAnnotation) => void;
}

export const BudgetVarianceReport: React.FC<BudgetVarianceReportProps> = ({
  currentAgg,
  weekRows,
  filteredAllWeeksRows,
  selectedWeekId,
  currency,
  scale,
  annotations,
  onSaveAnnotation,
}) => {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [draftOwner, setDraftOwner] = useState('');

  // Budget EBITDA -> Actual EBITDA true reconciliation bridge
  const bridgeSteps: WaterfallStep[] = useMemo(() => {
    const revDelta = currentAgg.revenue - currentAgg.budgetRevenue;
    const cogsDelta = -(currentAgg.totalCogs - currentAgg.budgetTotalCogs);
    const rdDelta = -(currentAgg.costs.engineeringRd - currentAgg.budgetCosts.engineeringRd);
    const smDelta = -(currentAgg.costs.salesMarketing - currentAgg.budgetCosts.salesMarketing);
    const gaDelta = -(
      currentAgg.costs.generalAdmin +
      currentAgg.costs.facilitiesIt -
      (currentAgg.budgetCosts.generalAdmin + currentAgg.budgetCosts.facilitiesIt)
    );

    return [
      {name: 'Budget EBITDA', value: currentAgg.budgetEbitda, kind: 'total', note: 'Board-approved plan'},
      {name: 'Revenue Var', value: revDelta, kind: revDelta >= 0 ? 'increase' : 'decrease', note: 'Top-line volume & mix impact'},
      {name: 'COGS Var', value: cogsDelta, kind: cogsDelta >= 0 ? 'increase' : 'decrease', note: 'Hosting, delivery & support delta'},
      {name: 'S&M Var', value: smDelta, kind: smDelta >= 0 ? 'increase' : 'decrease', note: 'Sales & marketing spend delta'},
      {name: 'R&D Var', value: rdDelta, kind: rdDelta >= 0 ? 'increase' : 'decrease', note: 'Engineering expense delta'},
      {name: 'G&A / IT Var', value: gaDelta, kind: gaDelta >= 0 ? 'increase' : 'decrease', note: 'Corporate overhead delta'},
      {name: 'Actual EBITDA', value: currentAgg.ebitda, kind: 'total', note: 'Reported weekly actual'},
    ];
  }, [currentAgg]);

  // Rolling 4-week forecast accuracy (MAPE)
  const forecastMetrics = useMemo(() => {
    const activeIdx = WEEKS.findIndex((w) => w.weekId === selectedWeekId);
    const startIdx = Math.max(0, activeIdx - 3);
    const windowWeeks = WEEKS.slice(startIdx, activeIdx + 1);

    let apeSum = 0;
    let biasSum = 0;
    windowWeeks.forEach((w) => {
      const agg = aggregateRows(filteredAllWeeksRows.filter((r) => r.weekId === w.weekId));
      if (agg.revenue > 0) {
        apeSum += Math.abs(agg.revenue - agg.forecastRevenue) / agg.revenue;
        biasSum += (agg.revenue - agg.forecastRevenue) / agg.revenue;
      }
    });
    const n = Math.max(windowWeeks.length, 1);
    return {
      mape: (apeSum / n) * 100,
      bias: (biasSum / n) * 100,
      revVsForecast: currentAgg.revenue - currentAgg.forecastRevenue,
    };
  }, [filteredAllWeeksRows, selectedWeekId, currentAgg]);

  // Top variance drivers table across BU × Cost/Rev lines
  const varianceWatchlist = useMemo(() => {
    const items: Array<{
      key: string;
      dimension: string;
      lineItem: string;
      higherIsBetter: boolean;
      actual: number;
      budget: number;
      variance: number;
      ebitdaImpact: number;
    }> = [];

    BUSINESS_UNITS.forEach((bu) => {
      const agg = aggregateRows(weekRows.filter((r) => r.businessUnit === bu));
      const revVar = agg.revenue - agg.budgetRevenue;
      items.push({
        key: `${selectedWeekId}|${bu}|revenue`,
        dimension: bu,
        lineItem: 'Net Revenue',
        higherIsBetter: true,
        actual: agg.revenue,
        budget: agg.budgetRevenue,
        variance: revVar,
        ebitdaImpact: revVar,
      });

      COST_LINES.filter((c) => c.group !== 'D&A').forEach((cl) => {
        const a = agg.costs[cl.key];
        const b = agg.budgetCosts[cl.key];
        const diff = a - b;
        if (Math.abs(diff) > 1500) {
          items.push({
            key: `${selectedWeekId}|${bu}|${cl.key}`,
            dimension: bu,
            lineItem: cl.label,
            higherIsBetter: false,
            actual: a,
            budget: b,
            variance: diff,
            ebitdaImpact: -diff,
          });
        }
      });
    });

    return items.sort((a, b) => Math.abs(b.ebitdaImpact) - Math.abs(a.ebitdaImpact)).slice(0, 12);
  }, [weekRows, selectedWeekId]);

  const startEdit = (key: string) => {
    const existing = annotations[key];
    setDraftNote(existing?.note || '');
    setDraftOwner(existing?.owner || 'Finance FP&A');
    setEditingKey(key);
  };

  const commitEdit = (key: string) => {
    onSaveAnnotation({
      key,
      note: draftNote.trim(),
      owner: draftOwner.trim() || 'Finance FP&A',
      updatedAt: new Date().toLocaleDateString('en-US', {month: 'short', day: 'numeric'}),
    });
    setEditingKey(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 print-avoid-break">
        <KpiCard
          label="Budget vs Actual EBITDA"
          value={formatMoney(currentAgg.ebitda - currentAgg.budgetEbitda, currency, scale, true)}
          subLabel={`Plan ${formatMoney(currentAgg.budgetEbitda, currency, scale)} → Actual ${formatMoney(currentAgg.ebitda, currency, scale)}`}
        />
        <KpiCard
          label="Revenue vs Forecast"
          value={formatMoney(forecastMetrics.revVsForecast, currency, scale, true)}
          actualValue={currentAgg.revenue}
          referenceValue={currentAgg.forecastRevenue}
          higherIsBetter={true}
          subLabel="forecast"
          currency={currency}
          scale={scale}
        />
        <KpiCard
          label="4-Week Forecast Accuracy"
          value={`${(100 - forecastMetrics.mape).toFixed(1)}%`}
          subLabel={`Rolling MAPE ${forecastMetrics.mape.toFixed(1)}%`}
        />
        <KpiCard
          label="4-Week Forecast Bias"
          value={formatPct(forecastMetrics.bias, true)}
          subLabel={forecastMetrics.bias >= 0 ? 'Conservative (actual above)' : 'Optimistic (actual below)'}
        />
      </div>

      {/* True Budget-to-Actual EBITDA Bridge */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 print-avoid-break">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Budget-to-Actual EBITDA Variance Bridge ({selectedWeekId})</h2>
            <p className="text-xs text-slate-500 mt-0.5">Exact mathematical reconciliation of earnings drivers versus board budget</p>
          </div>
          <div className="text-xs font-num text-slate-600">
            Net Gap: {formatMoney(currentAgg.ebitda - currentAgg.budgetEbitda, currency, scale, true)} (
            {formatPct(pctDelta(currentAgg.ebitda, currentAgg.budgetEbitda), true)})
          </div>
        </div>
        <WaterfallChart steps={bridgeSteps} currency={currency} scale={scale} height={310} />
      </div>

      {/* Editable Variance Commentary Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Top Variance Drivers & Commentary ({selectedWeekId})</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ranked by EBITDA impact · Add department-level explanations for the executive review meeting
          </p>
        </div>
        <div className="overflow-x-auto mis-scroll">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="text-left px-5 py-3">Business Unit</th>
                <th className="text-left px-3 py-3">Account</th>
                <th className="text-right px-4 py-3">Actual</th>
                <th className="text-right px-4 py-3">Budget</th>
                <th className="text-right px-4 py-3">Variance</th>
                <th className="text-left px-4 py-3 min-w-[260px]">Executive Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {varianceWatchlist.map((row) => {
                const ann = annotations[row.key];
                const isEditing = editingKey === row.key;
                return (
                  <tr key={row.key} className="hover:bg-slate-50/60 align-top">
                    <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">{row.dimension}</td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">{row.lineItem}</td>
                    <td className="px-4 py-3 text-right font-num text-slate-900">
                      {formatMoney(row.actual, currency, scale)}
                    </td>
                    <td className="px-4 py-3 text-right font-num text-slate-500">
                      {formatMoney(row.budget, currency, scale)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <VarianceLabel
                        actual={row.actual}
                        reference={row.budget}
                        higherIsBetter={row.higherIsBetter}
                        currency={currency}
                        scale={scale}
                      />
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {isEditing ? (
                        <div className="space-y-1.5 no-print">
                          <input
                            type="text"
                            placeholder="Driver explanation..."
                            value={draftNote}
                            onChange={(e) => setDraftNote(e.target.value)}
                            className="w-full border border-slate-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-navy-800/20"
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              placeholder="Owner"
                              value={draftOwner}
                              onChange={(e) => setDraftOwner(e.target.value)}
                              className="w-36 border border-slate-300 rounded px-2 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => commitEdit(row.key)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1e3a5f] text-white rounded text-xs font-medium cursor-pointer"
                            >
                              <Check className="w-3 h-3" /> Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingKey(null)}
                              className="px-2 py-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-2">
                          <span className={ann?.note ? 'text-slate-700 leading-relaxed' : 'text-slate-400 italic'}>
                            {ann?.note || 'No variance note added'}
                            {ann?.note && ann.owner && (
                              <span className="block text-[11px] text-slate-400 mt-0.5">
                                {ann.owner} · {ann.updatedAt}
                              </span>
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => startEdit(row.key)}
                            className="no-print p-1 text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                            aria-label="Edit explanation"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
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
