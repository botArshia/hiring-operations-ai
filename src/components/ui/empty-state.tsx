import { SecondaryButton } from "./button";

type EmptyStateProps = {
  title: string;
  description: string;
  ctaLabel?: string;
  onCtaClick?: () => void;
};

export function EmptyState({
  title,
  description,
  ctaLabel,
  onCtaClick,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-[var(--border)] bg-white/70 p-6 text-left shadow-sm">
      <div className="space-y-1">
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-600">{description}</p>
      </div>
      {ctaLabel ? (
        <SecondaryButton onClick={onCtaClick}>{ctaLabel}</SecondaryButton>
      ) : null}
    </div>
  );
}
