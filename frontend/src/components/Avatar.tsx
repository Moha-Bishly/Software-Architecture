import { useMemo } from 'react';

/**
 * Hue-stable gradient avatar. Same input name = same colors, every render.
 * Falls back to initials. Pass `imgUrl` to render an image instead.
 */

interface Props {
  name: string;
  size?: number;
  imgUrl?: string | null;
  ring?: boolean;
  className?: string;
  presence?: 'online' | 'away' | 'offline' | null;
}

function hueFor(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 360;
}

function initialsOf(s: string): string {
  if (!s) return '?';
  return s.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

export function Avatar({ name, size = 28, imgUrl, ring = false, className = '', presence = null }: Props) {
  const h = useMemo(() => hueFor(name), [name]);
  const initials = useMemo(() => initialsOf(name), [name]);

  const bg = `linear-gradient(135deg, hsl(${h} 70% 60%) 0%, hsl(${(h + 40) % 360} 70% 45%) 100%)`;

  return (
    <span className={`relative inline-flex shrink-0 ${className}`} style={{ width: size, height: size }}>
      <span
        className="inline-flex w-full h-full items-center justify-center rounded-full text-white font-semibold select-none"
        style={{
          background: bg,
          fontSize: Math.max(10, size * 0.36),
          boxShadow: ring
            ? `0 0 0 2px white, 0 0 0 3.5px hsl(${h} 70% 55%)`
            : 'inset 0 1px 0 rgba(255,255,255,.18)',
        }}
      >
        {imgUrl ? (
          <img src={imgUrl} alt={name} className="w-full h-full rounded-full object-cover" />
        ) : (
          initials
        )}
      </span>
      {presence && (
        <span
          className={`absolute right-0 bottom-0 rounded-full border-2 border-white ${
            presence === 'online'
              ? 'bg-emerald-500'
              : presence === 'away'
              ? 'bg-amber-500'
              : 'bg-ink-4'
          }`}
          style={{
            width: Math.max(8, size * 0.3),
            height: Math.max(8, size * 0.3),
            boxShadow: presence === 'online' ? '0 0 6px rgba(16,185,129,.7)' : undefined,
          }}
        />
      )}
    </span>
  );
}

/** Same hue function exported for reuse (e.g. project marks). */
export function hueForName(s: string): number {
  return hueFor(s);
}
