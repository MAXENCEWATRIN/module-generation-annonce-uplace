import { useCallback, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/** Toast bas-centré, éphémère (repris de la maquette). */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((msg: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMessage(msg);
    timer.current = setTimeout(() => setMessage(null), 2200);
  }, []);

  return { message, show };
}

export function Toast({ message }: { message: string | null }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'bg-foreground fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg px-4.5 py-2.5 text-[13px] text-white shadow-lg transition-all',
        message ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-1.5 opacity-0',
      )}
    >
      {message}
    </div>
  );
}
