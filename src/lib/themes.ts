import type { ColorMode, ThemePaletteId } from '../types';

export interface ThemeDefinition {
  id: ThemePaletteId;
  labelEn: string;
  labelUr: string;
  darkSwatch: string;
  lightSwatch: string;
  darkBg: string;
  lightBg: string;
  darkAccent: string;
  lightAccent: string;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'crimson',
    labelEn: 'Crimson',
    labelUr: 'سرخ',
    darkSwatch: '#ef4444',
    lightSwatch: '#dc2626',
    darkBg: '#070709',
    lightBg: '#f6f6f7',
    darkAccent: '#ef4444',
    lightAccent: '#dc2626',
  },
  {
    id: 'emerald',
    labelEn: 'Matrix',
    labelUr: 'میٹرکس',
    darkSwatch: '#22c55e',
    lightSwatch: '#059669',
    darkBg: '#040906',
    lightBg: '#f6f6f7',
    darkAccent: '#22c55e',
    lightAccent: '#059669',
  },
  {
    id: 'cobalt',
    labelEn: 'Cobalt',
    labelUr: 'کوبالٹ',
    darkSwatch: '#38bdf8',
    lightSwatch: '#0284c7',
    darkBg: '#050911',
    lightBg: '#f6f6f7',
    darkAccent: '#38bdf8',
    lightAccent: '#0284c7',
  },
  {
    id: 'amber',
    labelEn: 'Solar',
    labelUr: 'سولر',
    darkSwatch: '#f59e0b',
    lightSwatch: '#d97706',
    darkBg: '#0a0805',
    lightBg: '#f6f6f7',
    darkAccent: '#f59e0b',
    lightAccent: '#d97706',
  },
  {
    id: 'violet',
    labelEn: 'Violet',
    labelUr: 'بنفشی',
    darkSwatch: '#a855f7',
    lightSwatch: '#7c3aed',
    darkBg: '#08060c',
    lightBg: '#f6f6f7',
    darkAccent: '#a855f7',
    lightAccent: '#7c3aed',
  },
  {
    id: 'arctic',
    labelEn: 'Steel',
    labelUr: 'اسٹیل',
    darkSwatch: '#e2e8f0',
    lightSwatch: '#18181b',
    darkBg: '#08090b',
    lightBg: '#f6f6f7',
    darkAccent: '#e2e8f0',
    lightAccent: '#18181b',
  },
];

export function getCanvasColors(palette: ThemePaletteId, mode: ColorMode) {
  const def = THEMES.find((t) => t.id === palette) ?? THEMES[0];
  return {
    bg: mode === 'dark' ? def.darkBg : '#f2f2f5',
    accent: mode === 'dark' ? def.darkAccent : def.lightAccent,
    muted: mode === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,21,0.14)',
  };
}
