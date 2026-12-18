import { Plus, Minus } from 'lucide-react';

export function Stepper({ value, onChange, min = 0, label }) {
  return (
    <div className="stepper" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} aria-label="Kurangi"><Minus size={16} /></button>
      <b>{value}</b>
      <button type="button" onClick={() => onChange(value + 1)} aria-label="Tambah"><Plus size={16} /></button>
    </div>
  );
}
