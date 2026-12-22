export const colors = {
  background: '#F4F7FC',
  card: '#FFFFFF',
  text: '#0F172A',
  muted: '#64748B',
  border: '#E2E8F0',
  /** Royal blue: buttons, links, active states. */
  primary: '#2563EB',
  /** Deep navy: sidebar, strong text on light blue. */
  primaryDark: '#1E3A8A',
  primaryText: '#FFFFFF',
  primarySoft: '#EAF1FF',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  positive: '#16A34A',
  positiveSoft: '#ECFDF5',
  /** Extra money accent. */
  amber: '#D97706',
  amberSoft: '#FEF3C7',
} as const;

/** Gradients (expo-linear-gradient): hero cards and the sidebar. */
export const gradients = {
  hero: ['#3B82F6', '#2563EB', '#1D4ED8'] as const,
  sidebar: ['#1E3A8A', '#172554'] as const,
  extra: ['#6366F1', '#4F46E5', '#4338CA'] as const,
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 20 } as const;

/** Soft card shadow (boxShadow works on Android, iOS and web in RN 0.88). */
export const shadow = {
  card: { boxShadow: '0 2px 10px rgba(30, 58, 138, 0.07)' },
  raised: { boxShadow: '0 8px 24px rgba(37, 99, 235, 0.25)' },
} as const;
