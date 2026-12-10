import { useEffect, useRef, useState } from 'react';
import { formatPrice } from '../../utils/format';
import { periodLabel } from '../../utils/adminOrders';

// Revenue per period as columns (one series, so no legend: the card's title names it).
// Hover or arrow keys show a period's revenue and order count; the busiest period is labelled.
// Specs: columns at most 24px wide with a 2px gap, 4px rounded tops, hairline grid, pink series hue.

const HEIGHT = 240;
const M = { top: 22, right: 8, bottom: 28, left: 52 };

// 0 / 1,000 / 2,000 … : a clean step giving about four gridlines
const niceTicks = (max) => {
  if (max <= 0) return [0, 100];
  const rough = max / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= rough);
  const ticks = [];
  for (let v = 0; v < max + step; v += step) ticks.push(v);
  return ticks;
};

const compact = (n) => (n >= 10000 ? `${Math.round(n / 100) / 10}K` : n.toLocaleString('en-IN'));

// Column with a rounded top and a square base
const columnPath = (x, y, w, h) => {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
};

export default function RevenueChart({ series, group }) {
  const wrap = useRef(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.floor(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = series.length;
  const plotW = width - M.left - M.right;
  const plotH = HEIGHT - M.top - M.bottom;
  const max = Math.max(0, ...series.map((p) => p.revenue));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  const band = n ? plotW / n : plotW;
  const colW = Math.max(1, Math.min(24, band - 2));
  const y = (v) => M.top + plotH - (v / top) * plotH;
  const peak = max > 0 ? series.findIndex((p) => p.revenue === max) : -1;
  // About six date labels along the bottom
  const every = Math.max(1, Math.ceil(n / 6));

  const indexAt = (clientX) => {
    const box = wrap.current.getBoundingClientRect();
    const i = Math.floor((clientX - box.left - M.left) / band);
    return i >= 0 && i < n ? i : null;
  };

  const onKeyDown = (e) => {
    if (!n) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const by = e.key === 'ArrowLeft' ? -1 : 1;
      setActive((i) => Math.min(n - 1, Math.max(0, (i ?? n - 1) + (i == null ? 0 : by))));
    } else if (e.key === 'Escape') setActive(null);
  };

  const point = active != null ? series[active] : null;
  const tipX = active != null ? M.left + band * active + band / 2 : 0;

  return (
    <div ref={wrap} className="admin-chart">
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        tabIndex={0}
        aria-label={`Revenue by ${group}. Highest: ${peak >= 0 ? `${formatPrice(max)} (${periodLabel(series[peak].period, group, true)})` : 'no sales yet'}. Use the left and right arrow keys to read each ${group}.`}
        onPointerMove={(e) => setActive(indexAt(e.clientX))}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((i) => i ?? (n ? n - 1 : null))}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} className="admin-chart-grid" />
            <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="admin-chart-tick">₹{compact(t)}</text>
          </g>
        ))}

        {series.map((p, i) => {
          if (p.revenue <= 0) return null;
          const h = Math.max(1, y(0) - y(p.revenue));
          const x = M.left + band * i + (band - colW) / 2;
          const dim = active != null && active !== i;
          return <path key={p.period} d={columnPath(x, y(0) - h, colW, h)} className={`admin-chart-col${dim ? ' is-dim' : ''}`} />;
        })}

        {peak >= 0 && (
          <text x={M.left + band * peak + band / 2} y={y(max) - 6} textAnchor="middle" className="admin-chart-value">
            {formatPrice(max).replace('.00', '')}
          </text>
        )}

        {series.map((p, i) => (i % every === 0 || i === n - 1) && (n - 1 - i >= every / 2 || i === n - 1) && (
          <text key={p.period} x={M.left + band * i + band / 2} y={HEIGHT - 8} textAnchor="middle" className="admin-chart-tick">
            {periodLabel(p.period, group)}
          </text>
        ))}

        {active != null && <line x1={tipX} x2={tipX} y1={M.top} y2={y(0)} className="admin-chart-cursor" />}
      </svg>

      {point && (
        <div
          className="admin-chart-tip"
          role="status"
          style={{ left: Math.min(Math.max(tipX, 80), width - 80), top: M.top }}
        >
          <strong>{formatPrice(point.revenue)}</strong>
          <span>{periodLabel(point.period, group, true)}</span>
          <span>{point.orders} {point.orders === 1 ? 'order' : 'orders'}</span>
        </div>
      )}
    </div>
  );
}
