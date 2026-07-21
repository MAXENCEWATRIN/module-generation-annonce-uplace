import { cn } from '@/lib/utils';

export interface PillOption<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  name: string;
  value: T;
  options: readonly PillOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Sélecteur mono-choix façon « pills » (maquette Lovable).
 * Remplace visuellement les groupes de radios / les <select> à choix courts.
 */
export function PillGroup<T extends string>({
  name,
  value,
  options,
  onChange,
  className,
}: Props<T>) {
  return (
    <div role="radiogroup" aria-label={name} className={cn('flex flex-wrap gap-1.5', className)}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'cursor-pointer rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors',
              active
                ? 'border-primary bg-primary-soft text-primary-dark'
                : 'border-border bg-card text-foreground hover:border-primary hover:text-primary',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
