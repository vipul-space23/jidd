export const Theme = {
  colors: {
    background: '#0B0B0F',
    surface: '#14141B',
    surfaceElevated: '#1C1C26',
    border: '#2A2A38',
    text: '#F5F5F7',
    textSecondary: '#9CA3AF',
    textMuted: '#6B7280',
    accent: '#FF5A1F',
    accentPressed: '#E04810',
    accentSoft: 'rgba(255, 90, 31, 0.16)',
    success: '#22C55E',
    warning: '#F59E0B',
    danger: '#EF4444',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    full: 9999,
  },
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 26,
    hero: 36,
  },
} as const;

export type AppTheme = typeof Theme;
