import { Icon } from './Icon';

export function Stepper({ value, onChange, min = 1, label }: { value: number; onChange: (v: number) => void; min?: number; label: string }) {
  return (
    <div className="stepper__control" role="group" aria-label={label}>
      <button type="button" aria-label="Moins" disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Icon name="minus" />
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label="Plus" onClick={() => onChange(value + 1)}>
        <Icon name="add" />
      </button>
    </div>
  );
}
