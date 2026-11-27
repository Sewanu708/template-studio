export type SequenceBoardTheme = {
  background: '#fafafa';
  surface: '#FFFFFF';
  mutedSurface: '#F8F9FA';
  border: '#E9ECEF';
  text: '#00403D';
  textStrong: '#121416';
  textSubtle: '#495057';
  textMuted: '#868E96';
  primary: '#00403D';
  primaryHover: '#003532';
  primaryActive: '#002a28';
  accent: '#D07101';
  accentHover: '#A85A01';
  success: '#16A34A';
  danger: '#DC2626';
  info: '#1D4ED8';
  tealSoft: '#E6EFEF';
  tealPress: '#BFD4D3';
};

export type SequenceBoardIconName =
  | 'WorkflowIcon'
  | 'Plus'
  | 'Search'
  | 'Mail'
  | 'MessageSquare'
  | 'Clock'
  | 'MousePointerClick'
  | 'Eye'
  | 'CheckCircle2'
  | 'XCircle'
  | 'Settings'
  | 'Trash2';

export type SequenceNodeType = 'start' | 'email' | 'sms' | 'wait' | 'condition' | 'exit';
export type SequenceNodeTone =
  | 'start'
  | 'email'
  | 'sms'
  | 'wait'
  | 'condition'
  | 'exitSuccess'
  | 'exitError';
export type EdgeBranch = 'next' | 'else';
export type EdgeTone = 'default' | 'muted' | 'selected';
export type Duration =
  | `${number}${'ms' | 's' | 'm' | 'h' | 'd'}`
  | number
  | { value: number; unit: 'ms' | 's' | 'm' | 'h' | 'd' };

export type NodeDesign = {
  tone?: SequenceNodeTone;
  icon?: SequenceBoardIconName;
  iconVariant?: 'Linear' | 'Bold' | 'Bulk';
  density?: 'icon' | 'summary' | 'preview';
  boxSize?: 'sm' | 'md' | 'lg';
  collapsed?: boolean;
};

export type EdgeDesign = {
  tone?: EdgeTone;
  color?: string;
  stroke?: 'solid' | 'dashed';
  labelVisible?: boolean;
};

export type SequenceGoal = {
  id: string;
  label: string;
  description?: string;
  exitsOnAchieved: boolean;
};

export type GoalTrigger = {
  goalId: string;
  event: 'clicked' | 'opened' | 'delivered';
  target?: string;
  window?: Duration;
};

export type GoalEventType = 'clicked' | 'opened';

export type SequenceGoalIntent = {
  event: GoalEventType;
  eligibleTriggerNodeIds: string[];
};

export type ChannelGoalTrigger = {
  event: GoalEventType;
  targetId?: string;
};

export type ContactFieldType = 'text' | 'email' | 'number' | 'date' | 'boolean';

export type ContactField = {
  id: string;
  label: string;
  type: ContactFieldType;
  required?: boolean;
  metadata?: Record<string, unknown>;
};

export type AudienceSource =
  | {
      kind: 'manual';
      contactIds: string[];
      schema: ContactField[];
    }
  | {
      kind: 'import';
      importId: string;
      schema: ContactField[];
    };

export type SequenceStartConfig = {
  title: string;
  goal?: SequenceGoalIntent;
  audience?: AudienceSource;
};

export type ConditionRuleSource = 'contact' | 'behavior';
export type ConditionMatchMode = 'all' | 'any';
export type ConditionOperator =
  | 'equals'
  | 'notEquals'
  | 'isKnown'
  | 'isUnknown'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'greaterThan'
  | 'lessThan'
  | 'before'
  | 'after';

export type ConditionRule = {
  source: ConditionRuleSource;
  fieldId: string;
  operator: ConditionOperator;
  value?: string | number | boolean;
  sourceNodeId?: string;
};

export type ConditionBranch = {
  id: string;
  rules: ConditionRule[];
  match: ConditionMatchMode;
  label?: string;
};

export type ConditionConfig = {
  branches: ConditionBranch[];
  elseBranchId: string;
};

export type ConditionBranchHandleId = string;

export type BoardDesign = {
  theme?: SequenceBoardTheme;
  background?: string;
  grid?: boolean;
  [key: string]: unknown;
};

export type SequenceNodeData = {
  label?: string;
  description?: string;
  goalId?: string;
  goalTrigger?: GoalTrigger;
  startConfig?: SequenceStartConfig;
  channelGoalTrigger?: ChannelGoalTrigger;
  conditionConfig?: ConditionConfig;
  branch?: EdgeBranch;
  metric?: string;
  [key: string]: unknown;
};

export type SerializedSequenceNode = {
  id: string;
  type: SequenceNodeType;
  position: { x: number; y: number };
  data: SequenceNodeData;
  design?: NodeDesign;
  width?: number;
  height?: number;
  selected?: boolean;
  draggable?: boolean;
  connectable?: boolean;
  [key: string]: unknown;
};

export type SerializedSequenceEdge = {
  id: string;
  source: string;
  target: string;
  type?: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  label?: string;
  data?: Record<string, unknown> & {
    branch?: EdgeBranch;
    metric?: string;
  };
  design?: EdgeDesign;
  animated?: boolean;
  selected?: boolean;
  hidden?: boolean;
  [key: string]: unknown;
};

export type SequenceBoardDraft = {
  version: 1;
  id: string;
  name: string;
  nodes: SerializedSequenceNode[];
  edges: SerializedSequenceEdge[];
  viewport?: unknown;
  design?: BoardDesign;
  metadata?: Record<string, unknown>;
};

export type FlowLikePosition = {
  x: number;
  y: number;
};

export type FlowLikeNode = {
  id: string;
  type?: string;
  position?: FlowLikePosition;
  data?: Record<string, unknown>;
  width?: number;
  height?: number;
  selected?: boolean;
  draggable?: boolean;
  connectable?: boolean;
  [key: string]: unknown;
};

export type FlowLikeEdge = {
  id: string;
  source: string;
  target: string;
  type?: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  label?: string | null;
  data?: Record<string, unknown>;
  animated?: boolean;
  selected?: boolean;
  hidden?: boolean;
  [key: string]: unknown;
};
