import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  step: number | string;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Carte d'étape numérotée (pastille + titre), reprise de la maquette. */
export function StepCard({ step, title, description, children, className }: Props) {
  return (
    <section
      className={cn(
        'bg-card mb-4.5 rounded-xl border p-6 shadow-sm',
        className,
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="bg-primary-soft text-primary-dark inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold">
          {step}
        </span>
        <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
      </div>
      {description && (
        <p className="text-muted-foreground mt-1 text-[13px]">{description}</p>
      )}
      <div className="mt-4.5">{children}</div>
    </section>
  );
}
