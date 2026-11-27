import type { EdgeTone, SequenceBoardTheme, SequenceNodeTone } from './types';

export const sequenceBoardTheme: SequenceBoardTheme = {
  background: '#fafafa',
  surface: '#FFFFFF',
  mutedSurface: '#F8F9FA',
  border: '#E9ECEF',
  text: '#00403D',
  textStrong: '#121416',
  textSubtle: '#495057',
  textMuted: '#868E96',
  primary: '#00403D',
  primaryHover: '#003532',
  primaryActive: '#002a28',
  accent: '#D07101',
  accentHover: '#A85A01',
  success: '#16A34A',
  danger: '#DC2626',
  info: '#1D4ED8',
  tealSoft: '#E6EFEF',
  tealPress: '#BFD4D3',
};

export const edgeToneColors: Record<EdgeTone, string> = {
  default: '#35515A',
  muted: '#64748B',
  selected: '#B45309',
};

export const nodeToneStyles: Record<
  SequenceNodeTone,
  { background: string; border: string; icon: string }
> = {
  start: {
    background: '#E6EFEF',
    border: '#00403D',
    icon: '#00403D',
  },
  email: {
    background: '#FFFFFF',
    border: '#E9ECEF',
    icon: '#00403D',
  },
  sms: {
    background: '#F8F9FA',
    border: '#E9ECEF',
    icon: '#00403D',
  },
  wait: {
    background: '#F8F9FA',
    border: '#DEE2E6',
    icon: '#495057',
  },
  condition: {
    background: '#FFFFFF',
    border: '#D07101',
    icon: '#D07101',
  },
  exitSuccess: {
    background: '#F8F9FA',
    border: '#16A34A',
    icon: '#16A34A',
  },
  exitError: {
    background: '#F8F9FA',
    border: '#DC2626',
    icon: '#DC2626',
  },
};

export const defaultBoardTheme = sequenceBoardTheme;
