import type { CSSProperties } from 'react';
import {
  AddSquare,
  Clock,
  CloseCircle,
  Eye,
  Hierarchy,
  MessageSquare,
  Mouse,
  Sms,
  SearchNormal1,
  Setting2,
  TickCircle,
  Trash,
  type Icon,
} from 'iconsax-react';
import type { SequenceBoardIconName } from './types';

export type SequenceBoardIconVariant = 'Linear' | 'Bold' | 'Bulk' | 'Outline' | 'Broken';

export type SequenceBoardIconProps = {
  name: SequenceBoardIconName;
  size?: number | string;
  color?: string;
  variant?: SequenceBoardIconVariant;
  className?: string;
  style?: CSSProperties;
};

const boardIconMap: Record<SequenceBoardIconName, Icon> = {
  WorkflowIcon: Hierarchy,
  Plus: AddSquare,
  Search: SearchNormal1,
  Mail: Sms,
  MessageSquare: MessageSquare,
  Clock: Clock,
  MousePointerClick: Mouse,
  Eye: Eye,
  CheckCircle2: TickCircle,
  XCircle: CloseCircle,
  Settings: Setting2,
  Trash2: Trash,
};

export function getBoardIcon(name: SequenceBoardIconName): Icon {
  return boardIconMap[name] ?? MessageSquare;
}

export function SequenceBoardIcon({
  name,
  size = 18,
  color = '#00403D',
  variant = 'Linear',
  className,
  style,
}: SequenceBoardIconProps) {
  const IconComponent = getBoardIcon(name);

  return (
    <IconComponent
      size={size}
      color={color}
      variant={variant}
      className={className}
      style={style}
    />
  );
}

export const boardIconNames = [
  'WorkflowIcon',
  'Plus',
  'Search',
  'Mail',
  'MessageSquare',
  'Clock',
  'MousePointerClick',
  'Eye',
  'CheckCircle2',
  'XCircle',
  'Settings',
  'Trash2',
] as const satisfies readonly SequenceBoardIconName[];

export const BoardIcon = SequenceBoardIcon;
export const WorkflowIcon = (props: Omit<SequenceBoardIconProps, 'name'>) =>
  SequenceBoardIcon({ ...props, name: 'WorkflowIcon' });
export const Plus = (props: Omit<SequenceBoardIconProps, 'name'>) =>
  SequenceBoardIcon({ ...props, name: 'Plus' });
export const Search = (props: Omit<SequenceBoardIconProps, 'name'>) =>
  SequenceBoardIcon({ ...props, name: 'Search' });
export const Mail = (props: Omit<SequenceBoardIconProps, 'name'>) =>
  SequenceBoardIcon({ ...props, name: 'Mail' });
export const ClockIcon = (props: Omit<SequenceBoardIconProps, 'name'>) =>
  SequenceBoardIcon({ ...props, name: 'Clock' });
export const EyeIcon = (props: Omit<SequenceBoardIconProps, 'name'>) =>
  SequenceBoardIcon({ ...props, name: 'Eye' });
export const CheckCircleIcon = (props: Omit<SequenceBoardIconProps, 'name'>) =>
  SequenceBoardIcon({ ...props, name: 'CheckCircle2' });
export const CloseCircleIcon = (props: Omit<SequenceBoardIconProps, 'name'>) =>
  SequenceBoardIcon({ ...props, name: 'XCircle' });
export const SettingsIcon = (props: Omit<SequenceBoardIconProps, 'name'>) =>
  SequenceBoardIcon({ ...props, name: 'Settings' });
export const TrashIcon = (props: Omit<SequenceBoardIconProps, 'name'>) =>
  SequenceBoardIcon({ ...props, name: 'Trash2' });
export const SmsIcon = (props: Omit<SequenceBoardIconProps, 'name'>) =>
  SequenceBoardIcon({ ...props, name: 'MessageSquare' });
