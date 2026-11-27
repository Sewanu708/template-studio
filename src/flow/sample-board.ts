import type { SequenceBoardDraft } from './types';
import { defaultBoardDesign } from './constants';
import { sequenceBoardTheme } from './theme';

export const sampleBoard: SequenceBoardDraft = {
  version: 1,
  id: 'sample-sequence-board',
  name: 'Welcome Journey',
  design: {
    ...defaultBoardDesign,
    theme: sequenceBoardTheme,
  },
  nodes: [
    {
      id: 'start-node',
      type: 'start',
      position: { x: 0, y: 0 },
      data: {
        label: 'Start',
        description: 'Trigger the welcome sequence when a visitor arrives.',
        goalId: 'goal-welcome',
        branch: 'next',
      },
      design: {
        tone: 'start',
        icon: 'WorkflowIcon',
        iconVariant: 'Linear',
        density: 'icon',
        boxSize: 'md',
        collapsed: false,
      },
      width: 180,
    },
    {
      id: 'email-node',
      type: 'email',
      position: { x: 260, y: 0 },
      data: {
        label: 'Email',
        description: 'Deliver the welcome email to new visitors.',
        goalId: 'goal-welcome',
        goalTrigger: {
          goalId: 'goal-welcome',
          event: 'clicked',
          target: 'hero-cta',
        },
      },
      design: {
        tone: 'email',
        icon: 'Mail',
        iconVariant: 'Linear',
        density: 'icon',
        boxSize: 'md',
        collapsed: false,
      },
      width: 180,
    },
    {
      id: 'condition-node',
      type: 'condition',
      position: { x: 520, y: 0 },
      data: {
        label: 'Clicked?',
        description: 'Check whether the CTA was clicked after the welcome email.',
        goalId: 'goal-welcome',
        conditionConfig: {
          branches: [
            {
              id: 'condition-clicked-branch',
              label: 'Clicked in Welcome email',
              match: 'all',
              rules: [
                {
                  source: 'behavior',
                  fieldId: 'clicked',
                  operator: 'equals',
                  value: true,
                  sourceNodeId: 'email-node',
                },
              ],
            },
          ],
          elseBranchId: 'condition-else',
        },
      },
      design: {
        tone: 'condition',
        icon: 'MousePointerClick',
        iconVariant: 'Linear',
        density: 'icon',
        boxSize: 'md',
        collapsed: false,
      },
      width: 200,
    },
    {
      id: 'exit-node',
      type: 'exit',
      position: { x: 820, y: 0 },
      data: {
        label: 'Exit',
        description: 'The goal has been reached and the journey exits.',
      },
      design: {
        tone: 'exitSuccess',
        icon: 'CheckCircle2',
        iconVariant: 'Linear',
        density: 'icon',
        boxSize: 'sm',
        collapsed: false,
      },
      width: 160,
    },
    {
      id: 'sms-node',
      type: 'sms',
      position: { x: 520, y: 240 },
      data: {
        label: 'SMS',
        description: 'Send a short reminder if the user did not click.',
        goalId: 'goal-welcome',
      },
      design: {
        tone: 'sms',
        icon: 'MessageSquare',
        iconVariant: 'Linear',
        density: 'icon',
        boxSize: 'md',
        collapsed: false,
      },
      width: 180,
    },
  ],
  edges: [
    {
      id: 'edge-start-email',
      source: 'start-node',
      target: 'email-node',
      type: 'smoothstep',
      label: 'Next · 1,204 entered',
      data: {
        branch: 'next',
        metric: '1,204 entered',
      },
      design: {
        tone: 'default',
        stroke: 'solid',
        labelVisible: true,
      },
    },
    {
      id: 'edge-email-condition',
      source: 'email-node',
      target: 'condition-node',
      type: 'smoothstep',
      label: 'Next · 812 entered',
      data: {
        branch: 'next',
        metric: '812 entered',
      },
      design: {
        tone: 'default',
        stroke: 'solid',
        labelVisible: true,
      },
    },
    {
      id: 'edge-condition-exit',
      source: 'condition-node',
      sourceHandle: 'condition-clicked-branch',
      target: 'exit-node',
      type: 'smoothstep',
      label: 'Clicked in Welcome email · 812 entered',
      data: {
        branch: 'next',
        metric: '812 entered',
      },
      design: {
        tone: 'default',
        stroke: 'solid',
        labelVisible: true,
      },
    },
    {
      id: 'edge-condition-sms',
      source: 'condition-node',
      sourceHandle: 'condition-else',
      target: 'sms-node',
      type: 'smoothstep',
      label: 'Else · 392 entered',
      data: {
        branch: 'else',
        metric: '392 entered',
      },
      design: {
        tone: 'muted',
        stroke: 'dashed',
        labelVisible: true,
      },
    },
    {
      id: 'edge-sms-exit',
      source: 'sms-node',
      target: 'exit-node',
      type: 'smoothstep',
      label: 'Waiting · 84 current',
      data: {
        branch: 'next',
        metric: '84 current',
      },
      design: {
        tone: 'muted',
        stroke: 'dashed',
        labelVisible: true,
      },
    },
  ],
  metadata: {
    createdAt: '2026-11-17T00:00:00.000Z',
    source: 'phase-1-sample',
  },
};

export default sampleBoard;
