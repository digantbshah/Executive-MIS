import React, {useMemo} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {CurrencyCode, DisplayScale} from '../types/mis';
import {formatAxisMoney, formatMoney} from '../data/weeklyMisData';

export interface WaterfallStep {
  name: string;
  value: number;
  kind: 'total' | 'increase' | 'decrease';
  note?: string;
}

interface WaterfallChartProps {
  steps: WaterfallStep[];
  currency: CurrencyCode;
  scale: DisplayScale;
  height?: number;
}

interface ComputedBar {
  name: string;
  base: number;
  barValue: number;
  rawValue: number;
  kind: 'total' | 'increase' | 'decrease';
  note?: string;
  runningTotal: number;
}

export const WaterfallChart: React.FC<WaterfallChartProps> = ({
  steps,
  currency,
  scale,
  height = 290,
}) => {
  const {data, domain} = useMemo(() => {
    let running = 0;
    let minVal = 0;
    let maxVal = 0;

    const computed: ComputedBar[] = steps.map((step) => {
      if (step.kind === 'total') {
        const val = step.value;
        running = val;
        minVal = Math.min(minVal, 0, val);
        maxVal = Math.max(maxVal, val);
        return {
          name: step.name,
          base: val >= 0 ? 0 : val,
          barValue: Math.abs(val),
          rawValue: val,
          kind: 'total',
          note: step.note,
          runningTotal: running,
        };
      }

      const prev = running;
      const next = running + step.value;
      running = next;
      const low = Math.min(prev, next);
      const high = Math.max(prev, next);
      minVal = Math.min(minVal, low);
      maxVal = Math.max(maxVal, high);

      return {
        name: step.name,
        base: low,
        barValue: Math.abs(step.value),
        rawValue: step.value,
        kind: step.value >= 0 ? 'increase' : 'decrease',
        note: step.note,
        runningTotal: next,
      };
    });

    const pad = Math.max(Math.abs(maxVal - minVal) * 0.14, 10000);
    return {
      data: computed,
      domain: [minVal < 0 ? minVal - pad : 0, maxVal + pad] as [number, number],
    };
  }, [steps]);

  const formatAxis = (val: number) => formatAxisMoney(val, currency);

  return (
    <div style={{width: '100%', height}}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{top: 16, right: 12, left: 4, bottom: 8}} barCategoryGap="24%">
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="name"
            tick={{fill: '#475569', fontSize: 11, fontFamily: 'Public Sans, sans-serif'}}
            axisLine={{stroke: '#cbd5e1'}}
            tickLine={false}
            interval={0}
            angle={data.length > 7 ? -15 : 0}
            textAnchor={data.length > 7 ? 'end' : 'middle'}
            height={data.length > 7 ? 48 : 30}
          />
          <YAxis
            domain={domain}
            tickFormatter={formatAxis}
            tick={{fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace'}}
            axisLine={false}
            tickLine={false}
            width={68}
          />
          <ReferenceLine y={0} stroke="#94a3b8" strokeWidth={1} />
          <Tooltip
            cursor={{fill: 'rgba(15, 23, 42, 0.04)'}}
            content={({active, payload}) => {
              if (!active || !payload || !payload.length) return null;
              const row = payload[0].payload as ComputedBar;
              const signLabel =
                row.kind === 'total'
                  ? 'Balance'
                  : row.rawValue >= 0
                  ? 'Positive impact'
                  : 'Negative impact';
              return (
                <div className="bg-white border border-slate-200 rounded-md shadow-sm px-3 py-2 text-xs">
                  <div className="font-semibold text-slate-900">{row.name}</div>
                  {row.note && <div className="text-slate-500 mt-0.5">{row.note}</div>}
                  <div className="mt-1.5 flex items-center justify-between gap-4 font-num">
                    <span className="font-sans text-slate-500">{signLabel}</span>
                    <span
                      className={
                        row.kind === 'total'
                          ? 'font-semibold text-slate-900'
                          : row.rawValue >= 0
                          ? 'font-semibold text-emerald-700'
                          : 'font-semibold text-red-700'
                      }
                    >
                      {formatMoney(row.rawValue, currency, scale, row.kind !== 'total')}
                    </span>
                  </div>
                  {row.kind !== 'total' && (
                    <div className="mt-1 flex items-center justify-between gap-4 font-num text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                      <span className="font-sans">Running total</span>
                      <span>{formatMoney(row.runningTotal, currency, scale)}</span>
                    </div>
                  )}
                </div>
              );
            }}
          />
          {/* Transparent floating offset bar */}
          <Bar dataKey="base" stackId="wf" fill="transparent" isAnimationActive={false} />
          <Bar dataKey="barValue" stackId="wf" radius={[3, 3, 3, 3]} isAnimationActive={false}>
            {data.map((entry, idx) => {
              const fill =
                entry.kind === 'total'
                  ? '#1e3a5f'
                  : entry.kind === 'increase'
                  ? '#15803d'
                  : '#b91c1c';
              return <Cell key={`cell-${idx}`} fill={fill} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
