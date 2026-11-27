import type { BoardDesign, ConditionConfig, GoalTrigger, NodeDesign, SequenceGoal, SequenceNodeType } from './types';
import { sequenceBoardTheme } from './theme';

export const sequenceNodeTypes = ['start', 'email', 'sms', 'wait', 'condition', 'exit'] as const;
export const edgeBranchValues = ['next', 'else'] as const;

export const sequenceNodeBoxSizes = {
  sm: 68,
  md: 84,
  lg: 100,
} as const;

export const conditionBranchRowHeight = 32;
export const conditionBranchRowGap = 8;
export const conditionBranchChipWidth = 210;
export const conditionBranchColumnGap = 24;
export const conditionBranchAddHeight = 26;

export function createDefaultConditionConfig(nodeId: string): ConditionConfig {
  return {
    branches: [{ id: `${nodeId}-branch-1`, rules: [], match: 'all' }],
    elseBranchId: `${nodeId}-else`,
  };
}

export const defaultGoalPresets: SequenceGoal[] = [
  {
    id: 'goal-welcome',
    label: 'Welcome journey',
    description: 'Move the user from initial touch to a conversion event.',
    exitsOnAchieved: false,
  },
  {
    id: 'goal-purchase',
    label: 'Purchase intent',
    description: 'Capture the conversion signal for a product purchase.',
    exitsOnAchieved: true,
  },
];

export const defaultTriggerPresets: GoalTrigger[] = [
  { goalId: 'goal-welcome', event: 'clicked', target: 'primary-cta' },
  { goalId: 'goal-purchase', event: 'opened', target: 'checkout-email' },
  { goalId: 'goal-purchase', event: 'delivered', target: 'abandoned-cart' },
];

export const defaultNodeDesigns: Record<SequenceNodeType, NodeDesign> = {
  start: {
    tone: 'start',
    icon: 'WorkflowIcon',
    iconVariant: 'Linear',
    density: 'icon',
    boxSize: 'md',
    collapsed: false,
  },
  email: {
    tone: 'email',
    icon: 'Mail',
    iconVariant: 'Linear',
    density: 'icon',
    boxSize: 'md',
    collapsed: false,
  },
  sms: {
    tone: 'sms',
    icon: 'MessageSquare',
    iconVariant: 'Linear',
    density: 'icon',
    boxSize: 'md',
    collapsed: false,
  },
  wait: {
    tone: 'wait',
    icon: 'Clock',
    iconVariant: 'Linear',
    density: 'icon',
    boxSize: 'sm',
    collapsed: false,
  }, // wait can sit on the edge.
  condition: {
    tone: 'condition',
    icon: 'MousePointerClick',
    iconVariant: 'Linear',
    density: 'icon',
    boxSize: 'md',
    collapsed: false,
  }, // conditions can differ. a condition node should be a placeholder, the clients decides which condition it is.
  exit: {
    tone: 'exitSuccess',
    icon: 'CheckCircle2',
    iconVariant: 'Linear',
    density: 'icon',
    boxSize: 'sm',
    collapsed: false,
  },
};

export const defaultBoardDesign: BoardDesign = {
  theme: sequenceBoardTheme,
  background: '#fafafa',
  grid: true,
};
