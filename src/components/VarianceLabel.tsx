import React from 'react';
import {CurrencyCode, DisplayScale} from '../types/mis';
import {formatMoney, formatPct} from '../data/weeklyMisData';

interface VarianceLabelProps {
  actual: number;
  reference: number;
  /** True when higher numbers are good (Revenue, Gross Profit, EBITDA). False for Costs. */
  higherIsBetter: boolean;
  currency: CurrencyCode;
  scale: DisplayScale;
  mode?: 'money' | 'pct' | 'bps' | 'both';
  showTag?: boolean;
  className?: string;
}

export const VarianceLabel: React.FC<VarianceLabelProps> = ({
  actual,
  reference,
  higherIsBetter,
  currency,
  scale,
  mode = 'both',
  showTag = true,
  className = '',
}) => {
  const diff = actual - reference;
  const pct = Math.abs(reference) > 0.0001 ? (diff / Math.abs(reference)) * 100 : 0;

  const isNeutral = Math.abs(pct) < 0.05 && Math.abs(diff) < 50;
  const isFavorable = isNeutral ? null : higherIsBetter ? diff >= 0 : diff <= 0;

  const colorClass =
    isFavorable === null
      ? 'text-slate-500'
      : isFavorable
      ? 'text-emerald-700'
      : 'text-red-700';

  const tag = isFavorable === null ? 'On plan' : isFavorable ? 'Fav' : 'Unfav';

  let text = '';
  if (mode === 'money') {
    text = formatMoney(diff, currency, scale, true);
  } else if (mode === 'pct') {
    text = formatPct(pct, true, 1);
  } else if (mode === 'bps') {
    const bps = Math.round(diff * 100);
    const sign = bps > 0 ? '+' : '';
    text = `${sign}${bps} bps`;
  } else {
    text = `${formatMoney(diff, currency, scale, true)} (${formatPct(pct, true, 1)})`;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 font-num text-xs whitespace-nowrap ${colorClass} ${className}`}>
      <span>{text}</span>
      {showTag && (
        <span className="font-sans text-[11px] font-medium tracking-tight opacity-90">
          · {tag}
        </span>
      )}
    </span>
  );
};
