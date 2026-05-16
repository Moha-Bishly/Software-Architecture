import { useEffect, useMemo, useRef } from 'react';

interface Props {
  data: number[];
  width?: number;
  height?: number;
  /** Stroke color (defaults to brand-500). */
  color?: string;
  fill?: boolean;
  className?: string;
}

/** Tiny sparkline with an animated draw-on. */
export function Spark({
  data,
  width = 120,
  height = 40,
  color = '#5346f5',
  fill = true,
  className = '',
}: Props) {
  const pathRef = useRef<SVGPathElement | null>(null);

  const { line, area } = useMemo(() => {
    if (!data.length) return { line: '', area: '' };
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;
    const dx = width / (data.length - 1 || 1);
    const pts = data.map((d, i) => [
      i * dx,
      height - ((d - min) / range) * (height - 6) - 3,
    ] as [number, number]);
    const l = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
      .join(' ');
    const a = `${l} L ${width} ${height} L 0 ${height} Z`;
    return { line: l, area: a };
  }, [data, width, height]);

  useEffect(() => {
    const el = pathRef.current;
    if (!el) return;
    const len = el.getTotalLength();
    el.style.strokeDasharray = String(len);
    el.style.strokeDashoffset = String(len);
    // force reflow
    void el.getBoundingClientRect();
    el.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(.22,1,.36,1)';
    el.style.strokeDashoffset = '0';
  }, [line]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
    >
      {fill && <path d={area} fill={color} fillOpacity={0.12} />}
      <path
        ref={pathRef}
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
