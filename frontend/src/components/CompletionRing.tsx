import { useEffect, useRef, useState } from 'react';

/**
 * Animated completion ring. Drop-in replacement for the existing CompletionRing.
 *
 *   <CompletionRing percent={62} size={64} strokeWidth={6} label="62%" />
 */

interface Props {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sub?: string;
  /** CSS color for the ring fill; defaults to brand-500. */
  color?: string;
}

export function CompletionRing({
  percent,
  size = 64,
  strokeWidth = 6,
  label,
  sub,
  color = '#5346f5',
}: Props) {
  const [displayed, setDisplayed] = useState(0);
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    const target = Math.min(Math.max(percent, 0), 100);
    const start = performance.now();
    const duration = 900;

    function tick(now: number) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayed(eased * target);
      if (t < 1) animRef.current = requestAnimationFrame(tick);
    }

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [percent]);

  const r = (size - strokeWidth) / 2;
  const cx = size / 2;
  const circumference = 2 * Math.PI * r;
  const dash = (displayed / 100) * circumference;

  return (
    <div className="relative inline-flex" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={cx}
          cy={cx}
          r={r}
          fill="none"
          stroke="#ecece6"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={cx}
          cy={cx}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          style={{ transition: 'stroke-dasharray 0.05s linear' }}
        />
      </svg>
      {(label || sub) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          {label != null && (
            <span className="font-semibold text-ink-1" style={{ fontSize: size * 0.26 }}>
              {label}
            </span>
          )}
          {sub && <span className="text-[10px] text-ink-3">{sub}</span>}
        </div>
      )}
    </div>
  );
}
