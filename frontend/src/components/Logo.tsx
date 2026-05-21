/**
 * TaskFlow brand mark + wordmark.
 *
 * The mark is three offset rounded bars with a trailing dot — a task
 * moving diagonally through statuses (ToDo → Doing → Done).
 *
 * Use <Logo /> for the full lockup or pick <LogoMark> / <Wordmark> directly.
 */

interface MarkProps {
  size?: number;
  /** When true, mark sits inside a gradient brand badge. Default: true. */
  gradient?: boolean;
  className?: string;
}

export function LogoMark({ size = 30, gradient = true, className = '' }: MarkProps) {
  const inner = (
    <svg viewBox="0 0 24 24" width={size * 0.68} height={size * 0.68} fill="none">
      <rect x="3.5"  y="5.5"   width="8.5" height="2.5" rx="1.25" fill="currentColor" opacity="0.55" />
      <rect x="6.75" y="10.75" width="11"  height="2.5" rx="1.25" fill="currentColor" opacity="0.82" />
      <rect x="10"   y="16"    width="7"   height="2.5" rx="1.25" fill="currentColor" />
      <circle cx="18.25" cy="17.25" r="1.6" fill="currentColor" />
    </svg>
  );

  if (!gradient) {
    return (
      <span className={`inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
        {inner}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center text-white shadow-glow-brand ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: 'linear-gradient(135deg, #5346f5 0%, #7a3fde 100%)',
      }}
    >
      {inner}
    </span>
  );
}

interface WordmarkProps {
  size?: number;
  className?: string;
}

export function Wordmark({ size = 15, className = '' }: WordmarkProps) {
  return (
    <span
      className={`font-sans font-semibold leading-none tracking-[-0.025em] ${className}`}
      style={{ fontSize: size }}
    >
      Task
      <span
        className="font-serif italic font-medium"
        style={{ fontSize: size * 1.15, marginLeft: 3, letterSpacing: 0 }}
      >
        Flow
      </span>
    </span>
  );
}

interface LogoProps {
  size?: number;
  wordmarkSize?: number;
  className?: string;
  wordmarkClassName?: string;
  hideWordmark?: boolean;
}

export function Logo({
  size = 30,
  wordmarkSize = 15,
  className = '',
  wordmarkClassName = '',
  hideWordmark = false,
}: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      {!hideWordmark && <Wordmark size={wordmarkSize} className={wordmarkClassName} />}
    </span>
  );
}
