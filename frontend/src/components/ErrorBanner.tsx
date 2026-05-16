import { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';

interface Props {
  message: string | null;
}

export function ErrorBanner({ message }: Props) {
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    if (message) {
      setCurrent(message);
      setVisible(true);
      const timer = setTimeout(() => setVisible(false), 5000);
      return () => clearTimeout(timer);
    } else {
      setVisible(false);
    }
  }, [message]);

  if (!current || !visible) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-6 right-6 z-50 flex items-start gap-3 rounded-xl
                 border border-rose-200 bg-white px-4 py-3 shadow-dropdown
                 max-w-sm w-full animate-toast-in"
    >
      <AlertCircle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
      <p className="flex-1 text-sm text-slate-700">{current}</p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => setVisible(false)}
        className="shrink-0 text-slate-400 hover:text-slate-600 transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
