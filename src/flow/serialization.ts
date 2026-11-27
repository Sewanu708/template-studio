import { defaultNodeDesigns } from './constants';
import type {
  BoardDesign,
  EdgeBranch,
  EdgeDesign,
  FlowLikeEdge,
  FlowLikeNode,
  NodeDesign,
  SequenceBoardDraft,
  SequenceNodeType,
  SerializedSequenceEdge,
  SerializedSequenceNode,
} from './types';

const isSequenceNodeType = (value: string | undefined): value is SequenceNodeType =>
  value === 'start' ||
  value === 'email' ||
  value === 'sms' ||
  value === 'wait' ||
  value === 'condition' ||
  value === 'exit';

const getDefaultNodeDesign = (type: SequenceNodeType) => defaultNodeDesigns[type] ?? defaultNodeDesigns.start;

const asNodeType = (
  value: string | undefined,
  fallback: SequenceNodeType = 'start',
): SequenceNodeType => (isSequenceNodeType(value) ? value : fallback);

const asBranch = (value: unknown): EdgeBranch | undefined => {
  if (value === 'next' || value === 'else') {
    return value;
  }

  return undefined;
};

const asDesign = (value: unknown): EdgeDesign | undefined => {
  if (!value || typeof value !== 'object') {
    return undefined;
  }

  return value as EdgeDesign;
};

export function serializeNode(node: FlowLikeNode): SerializedSequenceNode {
  const normalizedData = { ...(node.data ?? {}) };
  const type = asNodeType(node.type, 'start');
  const design = (node.data && typeof node.data === 'object' && 'design' in node.data
    ? (node.data.design as Record<string, unknown> | undefined)
    : undefined) ?? getDefaultNodeDesign(type);

  return {
    id: node.id,
    type,
    position: node.position ?? { x: 0, y: 0 },
    data: {
      ...normalizedData,
      branch: asBranch(normalizedData.branch) ?? undefined,
    },
    design: design as NodeDesign,
    width: node.width,
    height: node.height,
    selected: node.selected,
    draggable: node.draggable,
    connectable: node.connectable,
  };
}

export function serializeEdge(edge: FlowLikeEdge): SerializedSequenceEdge {
  const normalizedData = { ...(edge.data ?? {}) };
  const label =
    typeof edge.label === 'string'
      ? edge.label
      : typeof normalizedData.label === 'string'
        ? normalizedData.label
        : undefined;

  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: edge.type,
    sourceHandle: edge.sourceHandle ?? null,
    targetHandle: edge.targetHandle ?? null,
    label,
    data: {
      ...normalizedData,
      branch: asBranch(normalizedData.branch),
      metric: typeof normalizedData.metric === 'string' ? normalizedData.metric : undefined,
    },
    design: asDesign(normalizedData.design) ?? asDesign((edge as { design?: unknown }).design),
    animated: edge.animated,
    selected: edge.selected,
    hidden: edge.hidden,
  };
}

export function serializeBoard(
  input: {
    id?: string;
    name?: string;
    viewport?: unknown;
    design?: BoardDesign;
    metadata?: Record<string, unknown>;
    nodes?: FlowLikeNode[];
    edges?: FlowLikeEdge[];
    getNodes?: () => FlowLikeNode[];
    getEdges?: () => FlowLikeEdge[];
  } = {},
): SequenceBoardDraft {
  const boardNodes = Array.isArray(input.nodes)
    ? input.nodes
    : typeof input.getNodes === 'function'
      ? input.getNodes()
      : [];

  const boardEdges = Array.isArray(input.edges)
    ? input.edges
    : typeof input.getEdges === 'function'
      ? input.getEdges()
      : [];

  const boardId = input.id ?? 'board';
  const boardName = input.name ?? 'Sequence Board';

  return {
    version: 1,
    id: boardId,
    name: boardName,
    nodes: boardNodes.map(serializeNode),
    edges: boardEdges.map(serializeEdge),
    viewport: input.viewport,
    design: input.design,
    metadata: input.metadata,
  };
}

export function hydrateNode(node: SerializedSequenceNode): FlowLikeNode {
  const { id, type, position, data, design, width, height, ...rest } = node;
  const baseData = { ...(data ?? {}) };

  return {
    ...rest,
    id,
    type,
    position: position ?? { x: 0, y: 0 },
    data: {
      ...baseData,
      design: design ?? getDefaultNodeDesign(type),
    },
    ...(typeof width === 'number' ? { width } : {}),
    ...(typeof height === 'number' ? { height } : {}),
  };
}

export function hydrateEdge(edge: SerializedSequenceEdge): FlowLikeEdge {
  const { id, source, target, type, sourceHandle, targetHandle, label, data, design, ...rest } = edge;

  return {
    ...rest,
    id,
    source,
    target,
    type,
    sourceHandle: sourceHandle ?? null,
    targetHandle: targetHandle ?? null,
    label: label ?? null,
    data: {
      ...(data ?? {}),
      ...(design ? { design } : {}),
    },
  };
}

export function hydrateBoard(
  draft: Partial<SequenceBoardDraft> | null | undefined,
): { nodes: FlowLikeNode[]; edges: FlowLikeEdge[] } {
  const nodes = Array.isArray(draft?.nodes) ? draft.nodes.map(hydrateNode) : [];
  const edges = Array.isArray(draft?.edges) ? draft.edges.map(hydrateEdge) : [];

  return { nodes, edges };
}

export default serializeBoard;
