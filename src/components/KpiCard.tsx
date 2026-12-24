import React from 'react';
import {CurrencyCode, DisplayScale} from '../types/mis';
import {formatMoney, formatPct} from '../data/weeklyMisData';

interface KpiCardProps {
  label: string;
  value: string;
  subLabel?: string;
  referenceValue?: number;
  actualValue?: number;
  higherIsBetter?: boolean;
  isMarginPoints?: boolean;
  currency?: CurrencyCode;
  scale?: DisplayScale;
  sparkline?: number[];
  sparklineColor?: string;
  onClick?: () => void;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subLabel,
  referenceValue,
  actualValue,
  higherIsBetter = true,
  isMarginPoints = false,
  currency = 'INR',
  scale = 'CR',
  sparkline,
  sparklineColor = '#1e3a5f',
  onClick,
}) => {
  const hasDelta = actualValue !== undefined && referenceValue !== undefined;
  let deltaText = '';
  let deltaTag = '';
  let deltaColor = 'text-slate-500';

  if (hasDelta) {
    const diff = actualValue - referenceValue;
    if (isMarginPoints) {
      const bps = Math.round(diff * 100);
      const sign = bps > 0 ? '+' : '';
      deltaText = `${sign}${bps} bps`;
      const isNeutral = Math.abs(bps) < 5;
      const fav = isNeutral ? null : higherIsBetter ? diff >= 0 : diff <= 0;
      deltaTag = fav === null ? 'On plan' : fav ? 'Fav' : 'Unfav';
      deltaColor = fav === null ? 'text-slate-500' : fav ? 'text-emerald-700' : 'text-red-700';
    } else {
      const pct = Math.abs(referenceValue) > 0.0001 ? (diff / Math.abs(referenceValue)) * 100 : 0;
      const isNeutral = Math.abs(pct) < 0.05;
      const fav = isNeutral ? null : higherIsBetter ? diff >= 0 : diff <= 0;
      deltaText = `${formatMoney(diff, currency, scale, true)} (${formatPct(pct, true, 1)})`;
      deltaTag = fav === null ? 'On plan' : fav ? 'Fav' : 'Unfav';
      deltaColor = fav === null ? 'text-slate-500' : fav ? 'text-emerald-700' : 'text-red-700';
    }
  }

  const renderSparkline = () => {
    if (!sparkline || sparkline.length < 2) return null;
    const min = Math.min(...sparkline);
    const max = Math.max(...sparkline);
    const span = max - min || 1;
    const w = 68;
    const h = 24;
    const pts = sparkline
      .map((v, i) => {
        const x = (i / (sparkline.length - 1)) * w;
        const y = h - 3 - ((v - min) / span) * (h - 6);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const lastY = h - 3 - ((sparkline[sparkline.length - 1] - min) / span) * (h - 6);
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible" aria-hidden="true">
        <polyline
          fill="none"
          stroke={sparklineColor}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={pts}
        />
        <circle cx={w} cy={lastY} r="2.2" fill={sparklineColor} />
      </svg>
    );
  };

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left w-full bg-white border border-slate-200 rounded-lg p-4 transition-colors duration-150 ${
        onClick ? 'hover:border-slate-300 hover:bg-slate-50/40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-800/30' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-slate-600 leading-snug">{label}</span>
        {renderSparkline()}
      </div>
      <div className="mt-2 font-num text-2xl font-semibold tracking-tight text-slate-900 leading-none">
        {value}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
        {hasDelta ? (
          <span className={`font-num font-medium ${deltaColor}`}>
            {deltaText}
            <span className="font-sans font-normal text-[11px] ml-1">· {deltaTag}</span>
          </span>
        ) : null}
        {subLabel && (
          <span className="text-slate-500 text-[11px]">
            {hasDelta ? `vs ${subLabel}` : subLabel}
          </span>
        )}
      </div>
    </Tag>
  );
};
