import type { StlSettings } from '../state/store';

export interface StlPreset extends StlSettings {
  id: string;
  label: string;
}

export const STL_PRESETS: StlPreset[] = [
  {
    id: 'classic-meeple',
    label: 'Classic Meeple',
    sizeAxis: 'height',
    sizeMm: 16,
    thicknessMm: 10,
    bevelMm: 0.5,
  },
  {
    id: 'chunky-meeple',
    label: 'Chunky Meeple',
    sizeAxis: 'height',
    sizeMm: 24,
    thicknessMm: 12,
    bevelMm: 0.6,
  },
  {
    id: 'token',
    label: 'Token / Coin',
    sizeAxis: 'height',
    sizeMm: 22,
    thicknessMm: 4,
    bevelMm: 0.4,
  },
  {
    id: 'standee',
    label: 'Standee',
    sizeAxis: 'height',
    sizeMm: 35,
    thicknessMm: 3,
    bevelMm: 0.2,
  },
];
