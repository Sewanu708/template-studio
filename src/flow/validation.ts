import type {
  AudienceSource,
  ConditionBranch,
  ConditionRule,
  ContactField,
  SequenceGoalIntent,
  SequenceBoardDraft,
  SequenceNodeData,
  SerializedSequenceNode,
} from './types';

export type FlowValidationIssue = {
  code: string;
  message: string;
  severity: 'error' | 'warning';
  nodeId?: string;
  edgeId?: string;
  fieldPath?: string;
};

type ValidationContext = {
  nodesById: Map<string, SerializedSequenceNode>;
  incomingByTarget: Map<string, string[]>;
  outgoingBySource: Map<string, SequenceBoardDraft['edges']>;
};

function getNodeData(node: SerializedSequenceNode): SequenceNodeData {
  return node.data ?? {};
}

function getAudienceSchema(source: AudienceSource | undefined): ContactField[] {
  return source?.schema ?? [];
}

function collectUpstreamNodeIds(
  nodeId: string,
  incomingByTarget: Map<string, string[]>,
): Set<string> {
  const upstream = new Set<string>();
  const pending = [...(incomingByTarget.get(nodeId) ?? [])];

  while (pending.length > 0) {
    const currentId = pending.pop();
    if (!currentId || upstream.has(currentId)) continue;
    upstream.add(currentId);
    pending.push(...(incomingByTarget.get(currentId) ?? []));
  }

  return upstream;
}

function addIssue(
  issues: FlowValidationIssue[],
  issue: FlowValidationIssue,
): void {
  issues.push(issue);
}

function indexAndValidateEdges(
  nodes: SerializedSequenceNode[],
  edges: SequenceBoardDraft['edges'],
  issues: FlowValidationIssue[],
): ValidationContext {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const incomingByTarget = new Map<string, string[]>();
  const outgoingBySource = new Map<string, SequenceBoardDraft['edges']>();
  const seenEdgeIds = new Set<string>();

  for (const edge of edges) {
    if (seenEdgeIds.has(edge.id)) {
      addIssue(issues, {
        code: 'duplicate-edge-id',
        message: `Edge ID "${edge.id}" is duplicated.`,
        severity: 'error',
        edgeId: edge.id,
      });
    }
    seenEdgeIds.add(edge.id);

    const source = nodesById.get(edge.source);
    const target = nodesById.get(edge.target);
    if (!source || !target) {
      addIssue(issues, {
        code: 'edge-node-missing',
        message: 'An edge references a node that does not exist.',
        severity: 'error',
        edgeId: edge.id,
      });
      continue;
    }

    if (edge.source === edge.target) {
      addIssue(issues, {
        code: 'self-connection',
        message: 'A node cannot connect to itself.',
        severity: 'error',
        edgeId: edge.id,
      });
    }
    if (source.type === 'exit') {
      addIssue(issues, {
        code: 'exit-has-outgoing-edge',
        message: 'An Exit node cannot have an outgoing connection.',
        severity: 'error',
        nodeId: source.id,
        edgeId: edge.id,
      });
    }
    if (target.type === 'start') {
      addIssue(issues, {
        code: 'start-has-incoming-edge',
        message: 'A Start node cannot have an incoming connection.',
        severity: 'error',
        nodeId: target.id,
        edgeId: edge.id,
      });
    }

    incomingByTarget.set(target.id, [...(incomingByTarget.get(target.id) ?? []), source.id]);
    outgoingBySource.set(source.id, [...(outgoingBySource.get(source.id) ?? []), edge]);
  }

  return { nodesById, incomingByTarget, outgoingBySource };
}

function validateStartNode(
  startNode: SerializedSequenceNode,
  context: ValidationContext,
  issues: FlowValidationIssue[],
): void {
  const startData = getNodeData(startNode);
  const startConfig = startData.startConfig;
  const audience = startConfig?.audience;
  const goal = startConfig?.goal;

  if (typeof startConfig?.title !== 'string' || !startConfig.title.trim()) {
    addIssue(issues, {
      code: 'sequence-title-missing',
      message: 'Add a sequence title.',
      severity: 'warning',
      nodeId: startNode.id,
      fieldPath: 'startConfig.title',
    });
  }

  validateAudienceSource(startNode, audience, issues);
  validateGoalBindings(startNode, goal, context.nodesById, issues);
}

function validateAudienceSource(
  startNode: SerializedSequenceNode,
  audience: AudienceSource | undefined,
  issues: FlowValidationIssue[],
): void {
  if (!audience) {
    addIssue(issues, {
      code: 'audience-source-missing',
      message: 'Choose an audience source.',
      severity: 'warning',
      nodeId: startNode.id,
      fieldPath: 'startConfig.audience',
    });
    return;
  }

  if (audience.kind === 'manual' && audience.contactIds.length === 0) {
    addIssue(issues, {
      code: 'audience-empty',
      message: 'Select at least one contact.',
      severity: 'warning',
      nodeId: startNode.id,
      fieldPath: 'startConfig.audience.contactIds',
    });
  }

  const fieldIds = new Set<string>();
  for (const field of getAudienceSchema(audience)) {
    if (fieldIds.has(field.id)) {
      addIssue(issues, {
        code: 'duplicate-contact-field',
        message: `Audience field ID "${field.id}" is duplicated.`,
        severity: 'error',
        nodeId: startNode.id,
        fieldPath: 'startConfig.audience.schema',
      });
    }
    fieldIds.add(field.id);
  }
}

function validateGoalBindings(
  startNode: SerializedSequenceNode,
  goal: SequenceGoalIntent | undefined,
  nodesById: ValidationContext['nodesById'],
  issues: FlowValidationIssue[],
): void {
  if (!goal) {
    addIssue(issues, {
      code: 'goal-missing',
      message: 'Choose a sequence goal.',
      severity: 'warning',
      nodeId: startNode.id,
      fieldPath: 'startConfig.goal',
    });
    return;
  }

  if (goal.eligibleTriggerNodeIds.length === 0) {
    addIssue(issues, {
      code: 'goal-trigger-unassigned',
      message: 'Assign at least one Email or SMS node to fulfill this goal.',
      severity: 'warning',
      nodeId: startNode.id,
      fieldPath: 'startConfig.goal.eligibleTriggerNodeIds',
    });
    return;
  }

  const eligibleIds = new Set<string>();
  for (const triggerNodeId of goal.eligibleTriggerNodeIds) {
    if (eligibleIds.has(triggerNodeId)) {
      addIssue(issues, {
        code: 'duplicate-goal-trigger',
        message: `Goal trigger node "${triggerNodeId}" is listed more than once.`,
        severity: 'error',
        nodeId: startNode.id,
        fieldPath: 'startConfig.goal.eligibleTriggerNodeIds',
      });
      continue;
    }
    eligibleIds.add(triggerNodeId);

    const triggerNode = nodesById.get(triggerNodeId);
    if (!triggerNode || (triggerNode.type !== 'email' && triggerNode.type !== 'sms')) {
      addIssue(issues, {
        code: 'goal-trigger-node-invalid',
        message: 'Goal triggers must reference an existing Email or SMS node.',
        severity: 'error',
        nodeId: startNode.id,
        fieldPath: 'startConfig.goal.eligibleTriggerNodeIds',
      });
      continue;
    }

    if (getNodeData(triggerNode).channelGoalTrigger?.event !== goal.event) {
      addIssue(issues, {
        code: 'goal-trigger-event-mismatch',
        message: 'The channel node trigger must match the sequence goal event.',
        severity: 'warning',
        nodeId: triggerNode.id,
        fieldPath: 'channelGoalTrigger.event',
      });
    }
  }
}

function validateConditionNode(
  node: SerializedSequenceNode,
  contactFieldIds: Set<string>,
  context: ValidationContext,
  issues: FlowValidationIssue[],
): void {
  const condition = getNodeData(node).conditionConfig;
  if (!condition) {
    addIssue(issues, {
      code: 'condition-config-missing',
      message: 'Add at least one rule branch and an Else fallback.',
      severity: 'warning',
      nodeId: node.id,
      fieldPath: 'conditionConfig',
    });
    return;
  }

  if (condition.branches.length === 0) {
    addIssue(issues, {
      code: 'condition-branch-missing',
      message: 'Add at least one rule branch before the Else fallback.',
      severity: 'warning',
      nodeId: node.id,
      fieldPath: 'conditionConfig.branches',
    });
  }

  const branchIds = new Set<string>();
  for (const branch of condition.branches) {
    validateConditionBranch(node, branch, branchIds, contactFieldIds, context, issues);
  }

  if (!condition.elseBranchId) {
    addIssue(issues, {
      code: 'condition-else-missing',
      message: 'Every Condition must have a permanent Else fallback.',
      severity: 'error',
      nodeId: node.id,
      fieldPath: 'conditionConfig.elseBranchId',
    });
  }

  validateConditionEdges(node, condition.elseBranchId, branchIds, context.outgoingBySource, issues);
}

function validateConditionBranch(
  node: SerializedSequenceNode,
  branch: ConditionBranch,
  branchIds: Set<string>,
  contactFieldIds: Set<string>,
  context: ValidationContext,
  issues: FlowValidationIssue[],
): void {
  if (branchIds.has(branch.id) || branch.id === getNodeData(node).conditionConfig?.elseBranchId) {
    addIssue(issues, {
      code: 'condition-branch-id-duplicate',
      message: `Condition branch ID "${branch.id}" is duplicated or reserved for Else.`,
      severity: 'error',
      nodeId: node.id,
      fieldPath: 'conditionConfig.branches',
    });
  }
  branchIds.add(branch.id);

  if (branch.rules.length === 0) {
    addIssue(issues, {
      code: 'condition-branch-needs-rule',
      message: `Branch ${branch.label ? `"${branch.label}"` : branch.id} needs at least one rule.`,
      severity: 'warning',
      nodeId: node.id,
      fieldPath: `conditionConfig.branches.${branch.id}.rules`,
    });
  }

  for (const rule of branch.rules) {
    validateConditionRule(node, branch.id, rule, contactFieldIds, context, issues);
  }
}

function validateConditionRule(
  node: SerializedSequenceNode,
  branchId: string,
  rule: ConditionRule,
  contactFieldIds: Set<string>,
  context: ValidationContext,
  issues: FlowValidationIssue[],
): void {
  if (rule.source === 'contact' && !contactFieldIds.has(rule.fieldId)) {
    addIssue(issues, {
      code: 'condition-contact-field-invalid',
      message: `Contact field "${rule.fieldId}" is not present in the Start audience schema.`,
      severity: 'error',
      nodeId: node.id,
      fieldPath: `conditionConfig.branches.${branchId}.rules`,
    });
  }

  if (rule.source !== 'behavior') return;

  const upstreamIds = collectUpstreamNodeIds(node.id, context.incomingByTarget);
  const sourceNode = rule.sourceNodeId ? context.nodesById.get(rule.sourceNodeId) : undefined;
  if (
    !sourceNode ||
    !upstreamIds.has(sourceNode.id) ||
    (sourceNode.type !== 'email' && sourceNode.type !== 'sms')
  ) {
    addIssue(issues, {
      code: 'condition-behavior-source-invalid',
      message: 'Behavior rules must reference an upstream Email or SMS node.',
      severity: 'error',
      nodeId: node.id,
      fieldPath: `conditionConfig.branches.${branchId}.rules`,
    });
  }
}

function validateConditionEdges(
  node: SerializedSequenceNode,
  elseBranchId: string,
  branchIds: Set<string>,
  outgoingBySource: ValidationContext['outgoingBySource'],
  issues: FlowValidationIssue[],
): void {
  for (const edge of outgoingBySource.get(node.id) ?? []) {
    const branchId = edge.sourceHandle;
    if (!branchId || (!branchIds.has(branchId) && branchId !== elseBranchId)) {
      addIssue(issues, {
        code: 'condition-edge-branch-invalid',
        message: 'A Condition edge must reference one of its configured branch handles.',
        severity: 'error',
        nodeId: node.id,
        edgeId: edge.id,
      });
    }
  }
}

export function validateSequenceBoard(
  draft: Pick<SequenceBoardDraft, 'nodes' | 'edges'>,
): FlowValidationIssue[] {
  const issues: FlowValidationIssue[] = [];
  const nodes = draft.nodes ?? [];
  const edges = draft.edges ?? [];

  if (nodes.length === 0) return issues;

  const startNodes = nodes.filter((node) => node.type === 'start');
  const startNode = startNodes[0];

  if (startNodes.length !== 1) {
    addIssue(issues, {
      code: 'start-node-count',
      message: 'A configured sequence must contain exactly one Start node.',
      severity: 'error',
    });
  }

  const context = indexAndValidateEdges(nodes, edges, issues);

  if (startNode) {
    validateStartNode(startNode, context, issues);
  }

  const audienceSchema = getAudienceSchema(startNode ? getNodeData(startNode).startConfig?.audience : undefined);
  const contactFieldIds = new Set(audienceSchema.map((field) => field.id));

  for (const node of nodes) {
    if (node.type === 'condition') validateConditionNode(node, contactFieldIds, context, issues);
  }

  return issues;
}