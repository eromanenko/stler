import type { ColorPreset } from '../app/colors';

export interface ColorSwatchPickerProps {
  label: string;
  value: string;
  presets: ColorPreset[];
  onChange: (color: string) => void;
}

export function ColorSwatchPicker({ label, value, presets, onChange }: ColorSwatchPickerProps) {
  const normalized = value.toLowerCase();

  return (
    <div className="card-section">
      <span className="card-label">{label}</span>
      <div className="color-swatches" role="group" aria-label={label}>
        {presets.map((preset) => {
          const active = normalized === preset.value.toLowerCase();
          return (
            <button
              key={preset.value}
              type="button"
              className={active ? 'color-swatch active' : 'color-swatch'}
              style={{ backgroundColor: preset.value }}
              aria-label={`${label}: ${preset.label}`}
              aria-pressed={active}
              title={preset.label}
              onClick={() => onChange(preset.value)}
            />
          );
        })}
        <label className="color-swatch color-swatch-custom" title="Custom color">
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#3b82f6'}
            aria-label={`${label}: Custom`}
            onChange={(e) => onChange(e.target.value)}
          />
        </label>
      </div>
    </div>
  );
}
