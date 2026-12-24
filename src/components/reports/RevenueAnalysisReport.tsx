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
  BUSINESS_UNITS,
  REGIONS,
  WEEKS,
  aggregateRows,
  formatAxisMoney,
  formatMoney,
  formatPct,
  pctDelta,
} from '../../data/weeklyMisData';
import {KpiCard} from '../KpiCard';
import {VarianceLabel} from '../VarianceLabel';

interface RevenueAnalysisReportProps {
  currentAgg: ComputedFinancials;
  priorAgg: ComputedFinancials;
  weekRows: WeeklySegmentRow[];
  filteredAllWeeksRows: WeeklySegmentRow[];
  selectedWeekId: string;
  currency: CurrencyCode;
  scale: DisplayScale;
  onDrillDown: (target: DrillDownTarget) => void;
}

export const RevenueAnalysisReport: React.FC<RevenueAnalysisReportProps> = ({
  currentAgg,
  priorAgg,
  weekRows,
  filteredAllWeeksRows,
  selectedWeekId,
  currency,
  scale,
  onDrillDown,
}) => {
  const [mixView, setMixView] = useState<'bu' | 'region'>('bu');
  const [sortKey, setSortKey] = useState<'revenue' | 'variance' | 'share'>('revenue');

  const trendByBu = useMemo(() => {
    return WEEKS.map((w) => {
      const wRows = filteredAllWeeksRows.filter((r) => r.weekId === w.weekId);
      const entry: Record<string, string | number> = {week: w.weekId};
      BUSINESS_UNITS.forEach((bu) => {
        entry[bu] = wRows.filter((r) => r.businessUnit === bu).reduce((s, r) => s + r.revenue, 0);
      });
      return entry;
    });
  }, [filteredAllWeeksRows]);

  const trendByRegion = useMemo(() => {
    return WEEKS.map((w) => {
      const wRows = filteredAllWeeksRows.filter((r) => r.weekId === w.weekId);
      const entry: Record<string, string | number> = {week: w.weekId};
      REGIONS.forEach((reg) => {
        entry[reg] = wRows.filter((r) => r.region === reg).reduce((s, r) => s + r.revenue, 0);
      });
      return entry;
    });
  }, [filteredAllWeeksRows]);

  const revenueMixBars = useMemo(() => {
    return [
      {name: 'Renewal', value: currentAgg.revenueMix.renewal, color: '#1e3a5f'},
      {name: 'Expansion', value: currentAgg.revenueMix.expansion, color: '#294e7d'},
      {name: 'New Logo', value: currentAgg.revenueMix.newLogo, color: '#0f766e'},
      {name: 'Churn', value: Math.abs(currentAgg.revenueMix.churn), color: '#b91c1c', isNegative: true},
    ];
  }, [currentAgg]);

  const regionalTable = useMemo(() => {
    const rows = REGIONS.map((region) => {
      const rRows = weekRows.filter((r) => r.region === region);
      const agg = aggregateRows(rRows);
      return {
        region,
        revenue: agg.revenue,
        budgetRevenue: agg.budgetRevenue,
        variance: agg.revenue - agg.budgetRevenue,
        share: currentAgg.revenue > 0 ? (agg.revenue / currentAgg.revenue) * 100 : 0,
        newLogo: agg.revenueMix.newLogo,
        expansion: agg.revenueMix.expansion,
        churn: agg.revenueMix.churn,
        pipeline: agg.pipelineValue,
      };
    });
    return rows.sort((a, b) => b[sortKey] - a[sortKey]);
  }, [weekRows, currentAgg.revenue, sortKey]);

  const annualizedRunRate = currentAgg.revenue * 52;
  const nrrApprox =
    currentAgg.revenueMix.renewal > 0
      ? ((currentAgg.revenueMix.renewal + currentAgg.revenueMix.expansion + currentAgg.revenueMix.churn) /
          currentAgg.revenueMix.renewal) *
        100
      : 0;
  const pipelineCoverage = currentAgg.revenue > 0 ? currentAgg.pipelineValue / currentAgg.revenue : 0;

  const formatAxis = (val: number) => formatAxisMoney(val, currency);

  const buColors = ['#1e3a5f', '#3b6ca8', '#0f766e', '#64748b'];
  const regColors = ['#1e3a5f', '#2e5f96', '#4f86b8', '#94a3b8'];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 print-avoid-break">
        <KpiCard
          label="Annualized Run-Rate (ARR Proxy)"
          value={formatMoney(annualizedRunRate, currency, scale === 'EXACT' ? 'CR' : scale)}
          actualValue={annualizedRunRate}
          referenceValue={priorAgg.revenue * 52}
          higherIsBetter={true}
          subLabel="prior week"
          currency={currency}
          scale={scale === 'EXACT' ? 'CR' : scale}
        />
        <KpiCard
          label="New Logo Bookings"
          value={formatMoney(currentAgg.revenueMix.newLogo, currency, scale)}
          actualValue={currentAgg.revenueMix.newLogo}
          referenceValue={priorAgg.revenueMix.newLogo}
          higherIsBetter={true}
          subLabel="prior week"
          currency={currency}
          scale={scale}
        />
        <KpiCard
          label="Expansion vs Churn Ratio"
          value={`${nrrApprox.toFixed(1)}%`}
          subLabel={`Expansion ${formatMoney(currentAgg.revenueMix.expansion, currency, scale)} · Churn ${formatMoney(currentAgg.revenueMix.churn, currency, scale)}`}
        />
        <KpiCard
          label="Active Pipeline Coverage"
          value={`${pipelineCoverage.toFixed(1)}×`}
          subLabel={`${formatMoney(currentAgg.pipelineValue, currency, scale)} open pipeline · ${currentAgg.activeAccounts.toLocaleString()} accounts`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 print-avoid-break">
        {/* Stacked Revenue Trend */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Weekly Revenue Trend by {mixView === 'bu' ? 'Business Unit' : 'Region'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">12-week rolling composition (W41–W52 FY26)</p>
            </div>
            <div className="no-print inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
              <button
                type="button"
                onClick={() => setMixView('bu')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  mixView === 'bu' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Business Unit
              </button>
              <button
                type="button"
                onClick={() => setMixView('region')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  mixView === 'region' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Region
              </button>
            </div>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={mixView === 'bu' ? trendByBu : trendByRegion}
                margin={{top: 8, right: 12, left: 4, bottom: 4}}
              >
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
                    const total = payload.reduce((s, p) => s + Number(p.value || 0), 0);
                    return (
                      <div className="bg-white border border-slate-200 rounded-md shadow-sm px-3 py-2.5 text-xs space-y-1">
                        <div className="font-semibold text-slate-900 pb-1 border-b border-slate-100">
                          {label} · Total {formatMoney(total, currency, scale)}
                        </div>
                        {payload.map((p, idx) => (
                          <div key={String(p.dataKey ?? idx)} className="flex items-center justify-between gap-5 font-num">
                            <span className="font-sans text-slate-600 inline-flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-xs" style={{backgroundColor: p.color}} />
                              {p.name}
                            </span>
                            <span className="text-slate-900">{formatMoney(Number(p.value), currency, scale)}</span>
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{fontSize: 12, paddingTop: 8}} />
                {(mixView === 'bu' ? BUSINESS_UNITS : REGIONS).map((key, idx) => (
                  <Bar
                    key={key}
                    dataKey={key}
                    stackId="rev"
                    fill={(mixView === 'bu' ? buColors : regColors)[idx]}
                    maxBarSize={32}
                    isAnimationActive={false}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Movement Mix */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Revenue Mix ({selectedWeekId})</h2>
            <p className="text-xs text-slate-500 mt-0.5">Click any bar to inspect its 12-week trend</p>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={revenueMixBars}
                layout="vertical"
                margin={{top: 4, right: 20, left: 10, bottom: 4}}
              >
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
                  tick={{fill: '#334155', fontSize: 12, fontFamily: 'Public Sans, sans-serif'}}
                  axisLine={false}
                  tickLine={false}
                  width={76}
                />
                <Tooltip
                  formatter={(value: unknown) => [formatMoney(Number(value), currency, scale), 'Amount']}
                  contentStyle={{borderColor: '#e2e8f0', borderRadius: 6, fontSize: 12}}
                />
                <Bar
                  dataKey="value"
                  radius={[0, 3, 3, 0]}
                  barSize={24}
                  isAnimationActive={false}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    if (entry?.name) {
                      onDrillDown({
                        type: 'revenueLine',
                        label: String(entry.name),
                        subtitle: 'Revenue Stream Trend',
                      });
                    }
                  }}
                >
                  {revenueMixBars.map((b) => (
                    <Cell key={b.name} fill={b.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
            <div className="flex justify-between font-num">
              <span className="font-sans text-slate-600">Net Recognized Revenue</span>
              <span className="font-semibold text-slate-900">{formatMoney(currentAgg.revenue, currency, scale)}</span>
            </div>
            <div className="flex justify-between font-num">
              <span className="font-sans text-slate-600">WoW Growth</span>
              <span className={currentAgg.revenue >= priorAgg.revenue ? 'text-emerald-700 font-medium' : 'text-red-700 font-medium'}>
                {formatPct(pctDelta(currentAgg.revenue, priorAgg.revenue), true)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Regional Revenue Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-avoid-break">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Regional Revenue & Bookings Breakdown</h2>
            <p className="text-xs text-slate-500 mt-0.5">Sorted by {sortKey} · Click a row to open regional history</p>
          </div>
          <div className="no-print flex items-center gap-1.5 text-xs text-slate-600">
            <span>Sort:</span>
            {(['revenue', 'variance', 'share'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setSortKey(k)}
                className={`px-2.5 py-1 rounded border text-xs capitalize transition-colors cursor-pointer ${
                  sortKey === k
                    ? 'border-[#1e3a5f] bg-navy-50 text-[#1e3a5f] font-medium'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto mis-scroll">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="text-left px-5 py-3">Region</th>
                <th className="text-right px-4 py-3">Revenue</th>
                <th className="text-right px-4 py-3">Share</th>
                <th className="text-right px-4 py-3">vs Budget</th>
                <th className="text-right px-4 py-3">New Logo</th>
                <th className="text-right px-4 py-3">Expansion</th>
                <th className="text-right px-4 py-3">Churn</th>
                <th className="text-right px-5 py-3">Pipeline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {regionalTable.map((r) => (
                <tr
                  key={r.region}
                  onClick={() =>
                    onDrillDown({
                      type: 'region',
                      label: r.region,
                      subtitle: 'Regional Revenue Performance',
                    })
                  }
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3 font-medium text-slate-900">{r.region}</td>
                  <td className="px-4 py-3 text-right font-num text-slate-900">
                    {formatMoney(r.revenue, currency, scale)}
                  </td>
                  <td className="px-4 py-3 text-right font-num text-slate-600">{formatPct(r.share)}</td>
                  <td className="px-4 py-3 text-right">
                    <VarianceLabel
                      actual={r.revenue}
                      reference={r.budgetRevenue}
                      higherIsBetter={true}
                      currency={currency}
                      scale={scale}
                    />
                  </td>
                  <td className="px-4 py-3 text-right font-num text-slate-700">
                    {formatMoney(r.newLogo, currency, scale)}
                  </td>
                  <td className="px-4 py-3 text-right font-num text-slate-700">
                    {formatMoney(r.expansion, currency, scale)}
                  </td>
                  <td className="px-4 py-3 text-right font-num text-red-700">
                    {formatMoney(r.churn, currency, scale)}
                  </td>
                  <td className="px-5 py-3 text-right font-num text-slate-700">
                    {formatMoney(r.pipeline, currency, scale)}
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
