import React, {useMemo, useState} from 'react';
import {Check, Edit3, Plus, Trash2} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ActionItem,
  ComputedFinancials,
  CurrencyCode,
  DisplayScale,
  DrillDownTarget,
  ExecutiveNote,
  WeeklySegmentRow,
} from '../../types/mis';
import {
  BUSINESS_UNITS,
  WEEKS,
  aggregateRows,
  formatAxisMoney,
  formatMoney,
  formatPct,
} from '../../data/weeklyMisData';
import {KpiCard} from '../KpiCard';
import {VarianceLabel} from '../VarianceLabel';
import {WaterfallChart, WaterfallStep} from '../WaterfallChart';

interface ExecutiveSummaryReportProps {
  currentAgg: ComputedFinancials;
  priorAgg: ComputedFinancials;
  weekRows: WeeklySegmentRow[];
  filteredAllWeeksRows: WeeklySegmentRow[];
  selectedWeekId: string;
  currency: CurrencyCode;
  scale: DisplayScale;
  note: ExecutiveNote;
  onSaveNote: (note: ExecutiveNote) => void;
  onDrillDown: (target: DrillDownTarget) => void;
}

export const ExecutiveSummaryReport: React.FC<ExecutiveSummaryReportProps> = ({
  currentAgg,
  priorAgg,
  weekRows,
  filteredAllWeeksRows,
  selectedWeekId,
  currency,
  scale,
  note,
  onSaveNote,
  onDrillDown,
}) => {
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [draftHeadline, setDraftHeadline] = useState(note.headline);
  const [draftRevHighlight, setDraftRevHighlight] = useState(note.revenueHighlight);
  const [draftCostHighlight, setDraftCostHighlight] = useState(note.costHighlight);
  const [addingAction, setAddingAction] = useState(false);
  const [newActionTitle, setNewActionTitle] = useState('');
  const [newActionOwner, setNewActionOwner] = useState('');
  const [newActionDue, setNewActionDue] = useState('Jan 20, 2027');
  const [newActionImpact, setNewActionImpact] = useState('2500000');

  const weeklySeries = useMemo(() => {
    return WEEKS.map((w) => {
      const rows = filteredAllWeeksRows.filter((r) => r.weekId === w.weekId);
      const agg = aggregateRows(rows);
      return {
        week: w.weekId,
        revenue: agg.revenue,
        totalCost: agg.totalCost,
        ebitda: agg.ebitda,
        ebitdaMargin: Number(agg.ebitdaMarginPct.toFixed(1)),
        grossMargin: Number(agg.grossMarginPct.toFixed(1)),
      };
    });
  }, [filteredAllWeeksRows]);

  const ebitdaBridgeSteps: WaterfallStep[] = useMemo(() => {
    return [
      {name: 'Revenue', value: currentAgg.revenue, kind: 'total', note: 'Weekly recognized revenue'},
      {name: 'COGS', value: -currentAgg.totalCogs, kind: 'decrease', note: 'Hosting, delivery, licensing & support'},
      {name: 'Gross Profit', value: currentAgg.grossProfit, kind: 'total', note: `${formatPct(currentAgg.grossMarginPct)} gross margin`},
      {name: 'R&D', value: -currentAgg.costs.engineeringRd, kind: 'decrease', note: 'Engineering & product'},
      {name: 'S&M', value: -currentAgg.costs.salesMarketing, kind: 'decrease', note: 'Sales & marketing'},
      {name: 'G&A / IT', value: -(currentAgg.costs.generalAdmin + currentAgg.costs.facilitiesIt), kind: 'decrease', note: 'General admin & facilities'},
      {name: 'EBITDA', value: currentAgg.ebitda, kind: 'total', note: `${formatPct(currentAgg.ebitdaMarginPct)} EBITDA margin`},
    ];
  }, [currentAgg]);

  const buSummary = useMemo(() => {
    return BUSINESS_UNITS.map((bu) => {
      const rows = weekRows.filter((r) => r.businessUnit === bu);
      return {bu, ...aggregateRows(rows)};
    });
  }, [weekRows]);

  const formatAxis = (val: number) => formatAxisMoney(val, currency);

  const handleOpenEdit = () => {
    setDraftHeadline(note.headline);
    setDraftRevHighlight(note.revenueHighlight);
    setDraftCostHighlight(note.costHighlight);
    setIsEditingNote(true);
  };

  const handleSaveCommentary = () => {
    onSaveNote({
      ...note,
      headline: draftHeadline.trim() || note.headline,
      revenueHighlight: draftRevHighlight.trim() || note.revenueHighlight,
      costHighlight: draftCostHighlight.trim() || note.costHighlight,
      updatedAt: new Date().toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'}),
    });
    setIsEditingNote(false);
  };

  const handleAddAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActionTitle.trim()) return;
    const item: ActionItem = {
      id: `act-${Date.now()}`,
      title: newActionTitle.trim(),
      owner: newActionOwner.trim() || 'Finance Lead',
      dueDate: newActionDue.trim() || 'Jan 30, 2027',
      status: 'Open',
      impactInr: Number(newActionImpact) || 0,
    };
    onSaveNote({
      ...note,
      actionItems: [...note.actionItems, item],
      updatedAt: new Date().toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'}),
    });
    setNewActionTitle('');
    setNewActionOwner('');
    setAddingAction(false);
  };

  const cycleActionStatus = (id: string) => {
    const order: Array<ActionItem['status']> = ['Open', 'In Progress', 'Closed'];
    const updated = note.actionItems.map((item) => {
      if (item.id !== id) return item;
      const next = order[(order.indexOf(item.status) + 1) % order.length];
      return {...item, status: next};
    });
    onSaveNote({...note, actionItems: updated});
  };

  const removeAction = (id: string) => {
    onSaveNote({...note, actionItems: note.actionItems.filter((i) => i.id !== id)});
  };

  const costToRevRatio = currentAgg.revenue > 0 ? (currentAgg.totalCost / currentAgg.revenue) * 100 : 0;
  const budgetCostToRevRatio = currentAgg.budgetRevenue > 0 ? (currentAgg.budgetTotalCost / currentAgg.budgetRevenue) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Executive Headline KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 print-avoid-break">
        <KpiCard
          label="Net Weekly Revenue"
          value={formatMoney(currentAgg.revenue, currency, scale)}
          actualValue={currentAgg.revenue}
          referenceValue={currentAgg.budgetRevenue}
          higherIsBetter={true}
          subLabel="budget"
          currency={currency}
          scale={scale}
          sparkline={weeklySeries.map((d) => d.revenue)}
          sparklineColor="#1e3a5f"
        />
        <KpiCard
          label="Total Operating Cost"
          value={formatMoney(currentAgg.totalCost, currency, scale)}
          actualValue={currentAgg.totalCost}
          referenceValue={currentAgg.budgetTotalCost}
          higherIsBetter={false}
          subLabel="budget"
          currency={currency}
          scale={scale}
          sparkline={weeklySeries.map((d) => d.totalCost)}
          sparklineColor="#64748b"
        />
        <KpiCard
          label="Gross Margin"
          value={formatPct(currentAgg.grossMarginPct)}
          actualValue={currentAgg.grossMarginPct}
          referenceValue={currentAgg.budgetGrossMarginPct}
          higherIsBetter={true}
          isMarginPoints={true}
          subLabel="budget"
          sparkline={weeklySeries.map((d) => d.grossMargin)}
          sparklineColor="#15803d"
        />
        <KpiCard
          label="Weekly EBITDA"
          value={formatMoney(currentAgg.ebitda, currency, scale)}
          actualValue={currentAgg.ebitda}
          referenceValue={currentAgg.budgetEbitda}
          higherIsBetter={true}
          subLabel="budget"
          currency={currency}
          scale={scale}
          sparkline={weeklySeries.map((d) => d.ebitda)}
          sparklineColor="#1e3a5f"
        />
        <KpiCard
          label="Cost / Revenue Ratio"
          value={formatPct(costToRevRatio)}
          actualValue={costToRevRatio}
          referenceValue={budgetCostToRevRatio}
          higherIsBetter={false}
          isMarginPoints={true}
          subLabel={`WoW ${formatMoney(currentAgg.revenue - priorAgg.revenue, currency, scale, true)} rev`}
        />
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 print-avoid-break">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">12-Week Revenue, Cost & EBITDA Margin</h2>
              <p className="text-xs text-slate-500 mt-0.5">Rolling weekly run-rate across selected business units and regions</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1e3a5f]" /> Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#cbd5e1]" /> Total Cost
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#15803d]" /> EBITDA %
              </span>
            </div>
          </div>
          <div className="h-[285px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={weeklySeries} margin={{top: 8, right: 12, left: 4, bottom: 4}}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="week"
                  tick={{fill: '#475569', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace'}}
                  axisLine={{stroke: '#cbd5e1'}}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tickFormatter={formatAxis}
                  tick={{fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace'}}
                  axisLine={false}
                  tickLine={false}
                  width={64}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={(v) => `${v}%`}
                  tick={{fill: '#15803d', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace'}}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                  domain={[0, 40]}
                />
                <Tooltip
                  content={({active, payload, label}) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as (typeof weeklySeries)[0];
                    return (
                      <div className="bg-white border border-slate-200 rounded-md shadow-sm px-3 py-2.5 text-xs space-y-1">
                        <div className="font-semibold text-slate-900 pb-1 border-b border-slate-100">
                          {label} FY26
                        </div>
                        <div className="flex justify-between gap-6 font-num">
                          <span className="font-sans text-slate-600">Revenue</span>
                          <span className="font-medium text-slate-900">{formatMoney(row.revenue, currency, scale)}</span>
                        </div>
                        <div className="flex justify-between gap-6 font-num">
                          <span className="font-sans text-slate-600">Total Cost</span>
                          <span className="text-slate-700">{formatMoney(row.totalCost, currency, scale)}</span>
                        </div>
                        <div className="flex justify-between gap-6 font-num">
                          <span className="font-sans text-slate-600">EBITDA</span>
                          <span className="font-medium text-emerald-700">
                            {formatMoney(row.ebitda, currency, scale)} ({formatPct(row.ebitdaMargin)})
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar yAxisId="left" dataKey="revenue" fill="#1e3a5f" radius={[2, 2, 0, 0]} maxBarSize={22} isAnimationActive={false} />
                <Bar yAxisId="left" dataKey="totalCost" fill="#cbd5e1" radius={[2, 2, 0, 0]} maxBarSize={22} isAnimationActive={false} />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="ebitdaMargin"
                  stroke="#15803d"
                  strokeWidth={2}
                  dot={{r: 3, fill: '#15803d'}}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Revenue-to-EBITDA Bridge ({selectedWeekId})</h2>
            <p className="text-xs text-slate-500 mt-0.5">Weekly P&L conversion waterfall from top-line to operating earnings</p>
          </div>
          <WaterfallChart steps={ebitdaBridgeSteps} currency={currency} scale={scale} height={285} />
        </div>
      </div>

      {/* Business Unit Executive Matrix */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-avoid-break">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Business Unit Performance Summary</h2>
            <p className="text-xs text-slate-500 mt-0.5">Click any row to inspect its 12-week trend and historical variance</p>
          </div>
          <span className="text-xs text-slate-500">{selectedWeekId} Actual vs Plan · {currency}</span>
        </div>
        <div className="overflow-x-auto mis-scroll">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="text-left px-5 py-3">Business Unit</th>
                <th className="text-right px-4 py-3">Revenue</th>
                <th className="text-right px-4 py-3">Rev vs Budget</th>
                <th className="text-right px-4 py-3">Total Cost</th>
                <th className="text-right px-4 py-3">Cost vs Budget</th>
                <th className="text-right px-4 py-3">Gross Margin</th>
                <th className="text-right px-5 py-3">EBITDA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {buSummary.map((row) => (
                <tr
                  key={row.bu}
                  onClick={() =>
                    onDrillDown({
                      type: 'bu',
                      label: row.bu,
                      subtitle: 'Business Unit Performance',
                    })
                  }
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3 font-medium text-slate-900">{row.bu}</td>
                  <td className="px-4 py-3 text-right font-num text-slate-900">
                    {formatMoney(row.revenue, currency, scale)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <VarianceLabel
                      actual={row.revenue}
                      reference={row.budgetRevenue}
                      higherIsBetter={true}
                      currency={currency}
                      scale={scale}
                    />
                  </td>
                  <td className="px-4 py-3 text-right font-num text-slate-700">
                    {formatMoney(row.totalCost, currency, scale)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <VarianceLabel
                      actual={row.totalCost}
                      reference={row.budgetTotalCost}
                      higherIsBetter={false}
                      currency={currency}
                      scale={scale}
                    />
                  </td>
                  <td className="px-4 py-3 text-right font-num text-slate-800">
                    {formatPct(row.grossMarginPct)}
                  </td>
                  <td className="px-5 py-3 text-right font-num font-medium text-slate-900">
                    {formatMoney(row.ebitda, currency, scale)}
                    <span className="block text-[11px] font-normal text-slate-500">
                      {formatPct(row.ebitdaMarginPct)}
                    </span>
                  </td>
                </tr>
              ))}
              {/* Consolidated Total Row */}
              <tr className="bg-slate-50 border-t border-slate-200 font-semibold">
                <td className="px-5 py-3 text-slate-900">Consolidated Total</td>
                <td className="px-4 py-3 text-right font-num text-slate-900">
                  {formatMoney(currentAgg.revenue, currency, scale)}
                </td>
                <td className="px-4 py-3 text-right">
                  <VarianceLabel
                    actual={currentAgg.revenue}
                    reference={currentAgg.budgetRevenue}
                    higherIsBetter={true}
                    currency={currency}
                    scale={scale}
                  />
                </td>
                <td className="px-4 py-3 text-right font-num text-slate-900">
                  {formatMoney(currentAgg.totalCost, currency, scale)}
                </td>
                <td className="px-4 py-3 text-right">
                  <VarianceLabel
                    actual={currentAgg.totalCost}
                    reference={currentAgg.budgetTotalCost}
                    higherIsBetter={false}
                    currency={currency}
                    scale={scale}
                  />
                </td>
                <td className="px-4 py-3 text-right font-num text-slate-900">
                  {formatPct(currentAgg.grossMarginPct)}
                </td>
                <td className="px-5 py-3 text-right font-num text-slate-900">
                  {formatMoney(currentAgg.ebitda, currency, scale)}
                  <span className="block text-[11px] font-normal text-slate-600">
                    {formatPct(currentAgg.ebitdaMarginPct)}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Executive Commentary & Action Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 print-avoid-break">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Executive Weekly Commentary</h2>
              <p className="text-xs text-slate-500 mt-0.5">{selectedWeekId} FY26 · Updated {note.updatedAt}</p>
            </div>
            {!isEditingNote ? (
              <button
                type="button"
                onClick={handleOpenEdit}
                className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Brief
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSaveCommentary}
                className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1e3a5f] rounded-md hover:bg-[#132540] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5" /> Save Brief
              </button>
            )}
          </div>

          {!isEditingNote ? (
            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <p className="text-slate-900 font-medium">{note.headline}</p>
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-1">Revenue Drivers</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{note.revenueHighlight}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-1">Cost & Margin Watchlist</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{note.costHighlight}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Executive Headline</label>
                <textarea
                  value={draftHeadline}
                  onChange={(e) => setDraftHeadline(e.target.value)}
                  rows={2}
                  className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy-800/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Revenue Drivers</label>
                <textarea
                  value={draftRevHighlight}
                  onChange={(e) => setDraftRevHighlight(e.target.value)}
                  rows={2}
                  className="w-full text-xs border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy-800/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Cost & Margin Watchlist</label>
                <textarea
                  value={draftCostHighlight}
                  onChange={(e) => setDraftCostHighlight(e.target.value)}
                  rows={2}
                  className="w-full text-xs border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy-800/20"
                />
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Executive Action Items</h2>
              <p className="text-xs text-slate-500 mt-0.5">Click a status label to advance Open → In Progress → Closed</p>
            </div>
            <button
              type="button"
              onClick={() => setAddingAction((v) => !v)}
              className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Add Action
            </button>
          </div>

          {addingAction && (
            <form onSubmit={handleAddAction} className="mb-4 p-3 border border-slate-200 rounded-md bg-slate-50/70 space-y-2.5 no-print">
              <input
                type="text"
                placeholder="Action item title..."
                value={newActionTitle}
                onChange={(e) => setNewActionTitle(e.target.value)}
                required
                className="w-full text-xs bg-white border border-slate-300 rounded px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-navy-800/20"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Owner"
                  value={newActionOwner}
                  onChange={(e) => setNewActionOwner(e.target.value)}
                  className="text-xs bg-white border border-slate-300 rounded px-2.5 py-1.5"
                />
                <input
                  type="text"
                  placeholder="Due date"
                  value={newActionDue}
                  onChange={(e) => setNewActionDue(e.target.value)}
                  className="text-xs bg-white border border-slate-300 rounded px-2.5 py-1.5"
                />
                <input
                  type="number"
                  placeholder="Est. impact (₹)"
                  value={newActionImpact}
                  onChange={(e) => setNewActionImpact(e.target.value)}
                  className="text-xs bg-white border border-slate-300 rounded px-2.5 py-1.5 font-num"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddingAction(false)}
                  className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 text-xs font-medium text-white bg-[#1e3a5f] rounded hover:bg-[#132540] cursor-pointer"
                >
                  Save Action
                </button>
              </div>
            </form>
          )}

          {note.actionItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-md">
              No action items recorded for {selectedWeekId}. Click Add Action to track cost or revenue follow-ups.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {note.actionItems.map((item) => {
                const statusColor =
                  item.status === 'Closed'
                    ? 'text-emerald-700'
                    : item.status === 'In Progress'
                    ? 'text-amber-700'
                    : 'text-slate-700';
                return (
                  <div key={item.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className={`text-sm font-medium ${item.status === 'Closed' ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5">
                        <span>{item.owner}</span>
                        <span aria-hidden="true">·</span>
                        <span>Due {item.dueDate}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-num">{formatMoney(item.impactInr, currency, scale)} est.</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => cycleActionStatus(item.id)}
                        className={`text-xs font-medium hover:underline cursor-pointer whitespace-nowrap ${statusColor}`}
                        title="Click to cycle status"
                      >
                        {item.status}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAction(item.id)}
                        className="no-print p-1 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
