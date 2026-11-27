import {
  addEdge,
  type Connection,
  type Edge,
  type IsValidConnection,
  type Node,
  type ReactFlowInstance,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  conditionBranchChipWidth,
  conditionBranchColumnGap,
  conditionBranchRowGap,
  conditionBranchRowHeight,
  createDefaultConditionConfig,
  defaultNodeDesigns,
  sequenceNodeBoxSizes,
} from '../constants';
import { mockContactSchema, mockContacts } from '../mock-contacts';
import type { ConditionConfig, GoalEventType, NodeDesign, SequenceStartConfig } from '../types';
import type { NodeTypeOption } from './node-add-menu';

export type FlowNodeData = {
  label: string;
  goal: string;
  audience: string;
  draftName: string;
  preview?: string;
  design?: NodeDesign;
  startConfig?: SequenceStartConfig;
  conditionConfig?: ConditionConfig;
};

export type PickerState = {
  sourceNodeId?: string;
  sourceHandleId?: string;
  edgeId?: string;
  position: { x: number; y: number };
};

type SequenceBoardContextValue = {
  nodes: Node<FlowNodeData>[];
  edges: Edge[];
  onNodesChange: ReturnType<typeof useNodesState<Node<FlowNodeData>>>[2];
  onEdgesChange: ReturnType<typeof useEdgesState<Edge>>[2];
  onConnect: (connection: Connection) => void;
  isValidConnection: IsValidConnection;
  onFlowInit: (instance: ReactFlowInstance<Node<FlowNodeData>, Edge>) => void;
  hasStartNode: boolean;
  panelOpen: boolean;
  openStartSetup: () => void;
  closeStartSetup: () => void;
  goalEvent: GoalEventType;
  startTitle: string;
  selectedContactIds: string[];
  contacts: typeof mockContacts;
  onTitleChange: (value: string) => void;
  onGoalEventChange: (value: GoalEventType) => void;
  onContactToggle: (contactId: string) => void;
  createStart: () => void;
  picker: PickerState | null;
  addNode: (type: NodeTypeOption) => void;
  closePicker: () => void;
};

const SequenceBoardContext = createContext<SequenceBoardContextValue | null>(null);

const NODE_GAP = 180;
const BRANCH_COLUMN_GAP = 260;

const nodeTypeNames = {
  startNode: 'Start',
  emailNode: 'Email',
  smsNode: 'SMS',
  waitNode: 'Wait',
  conditionNode: 'Condition',
  exitNode: 'Exit',
} as const;

function getNodeBodySize(node: Node<FlowNodeData>) {
  return sequenceNodeBoxSizes[node.data.design?.boxSize ?? 'md'];
}

function createNode(type: NodeTypeOption, index: number, position?: { x: number; y: number }): Node<FlowNodeData> {
  const nodeTypes: Record<NodeTypeOption, keyof typeof nodeTypeNames> = {
    start: 'startNode',
    email: 'emailNode',
    sms: 'smsNode',
    wait: 'waitNode',
    condition: 'conditionNode',
    exit: 'exitNode',
  };
  const labels: Record<NodeTypeOption, string> = {
    start: 'Start',
    email: 'Email',
    sms: 'SMS',
    wait: 'Wait',
    condition: 'Clicked?',
    exit: 'Exit',
  };
  const label = labels[type];
  const designType = type === 'start' ? 'start' : type === 'email' ? 'email' : type === 'sms' ? 'sms' : type === 'wait' ? 'wait' : type === 'condition' ? 'condition' : 'exit';
  const id = `${type}-${Date.now()}-${index}`;

  return {
    id,
    type: nodeTypes[type],
    position: position ?? { x: 260 + index * 48, y: 180 + index * 48 },
    data: {
      label,
      goal: 'Goal not set',
      audience: 'Audience not set',
      draftName: label,
      preview: `${label} · design mode`,
      design: defaultNodeDesigns[designType],
      ...(type === 'condition' ? { conditionConfig: createDefaultConditionConfig(id) } : {}),
    },
    selected: false,
    draggable: true,
    dragHandle: '.sequence-node-drag-handle',
    connectable: true,
  };
}

function clampPickerPosition(x: number, y: number) {
  return {
    x: Math.min(window.innerWidth - 230, Math.max(12, x + 10)),
    y: Math.min(window.innerHeight - 360, Math.max(12, y - 18)),
  };
}

export function SequenceBoardProvider({ children }: { children: ReactNode }) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<FlowNodeData>>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [goalEvent, setGoalEvent] = useState<GoalEventType>('clicked');
  const [startTitle, setStartTitle] = useState('Untitled sequence');
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);
  const [picker, setPicker] = useState<PickerState | null>(null);
  const reactFlowRef = useRef<ReactFlowInstance<Node<FlowNodeData>, Edge> | null>(null);

  const hasStartNode = useMemo(() => nodes.some((node) => node.type === 'startNode'), [nodes]);

  const isValidConnection = useCallback<IsValidConnection>((connection) => {
    const source = nodes.find((node) => node.id === connection.source);
    const target = nodes.find((node) => node.id === connection.target);

    if (!source || !target || source.id === target.id) return false;
    if (source.type === 'exitNode' || target.type === 'startNode') return false;

    if (source.type === 'conditionNode') {
      const config = source.data.conditionConfig ?? createDefaultConditionConfig(source.id);
      const allowedHandles = new Set([...config.branches.map((branch) => branch.id), config.elseBranchId]);
      if (!connection.sourceHandle || !allowedHandles.has(connection.sourceHandle)) return false;
      return !edges.some((edge) => edge.source === source.id && edge.sourceHandle === connection.sourceHandle);
    }

    if (connection.sourceHandle) return false;
    return !edges.some((edge) => edge.source === source.id);
  }, [edges, nodes]);

  const onConnect = useCallback((connection: Connection) => {
    if (!isValidConnection(connection)) return;

    const source = nodes.find((node) => node.id === connection.source);
    const config = source?.type === 'conditionNode'
      ? source.data.conditionConfig ?? createDefaultConditionConfig(source.id)
      : undefined;
    const branchIndex = config?.branches.findIndex((branch) => branch.id === connection.sourceHandle) ?? -1;
    const isElse = Boolean(config && connection.sourceHandle === config.elseBranchId);
    const label = branchIndex >= 0
      ? config?.branches[branchIndex]?.label ?? `Branch ${branchIndex + 1}`
      : isElse ? 'Else' : undefined;
    const tone = isElse ? 'muted' : 'default';

    setEdges((current) => addEdge({
      ...connection,
      type: 'branchEdge',
      data: { tone, animated: true, ...(label ? { label } : {}), sourceType: source?.type },
    }, current));
  }, [isValidConnection, nodes, setEdges]);

  const onFlowInit = useCallback((instance: ReactFlowInstance<Node<FlowNodeData>, Edge>) => {
    reactFlowRef.current = instance;
  }, []);

  useEffect(() => {
    const handleOpenPicker = (event: Event) => {
      const detail = (event as CustomEvent<{
        sourceNodeId: string;
        sourceHandleId?: string;
        x: number;
        y: number;
      }>).detail;

      setPicker({
        sourceNodeId: detail.sourceNodeId,
        sourceHandleId: detail.sourceHandleId,
        position: clampPickerPosition(detail.x, detail.y),
      });
    };

    const handleInsertPicker = (event: Event) => {
      const detail = (event as CustomEvent<{ edgeId: string; x: number; y: number }>).detail;
      setPicker({ edgeId: detail.edgeId, position: clampPickerPosition(detail.x, detail.y) });
    };

    const handleAddConditionBranch = (event: Event) => {
      const { nodeId } = (event as CustomEvent<{ nodeId: string }>).detail;
      setNodes((current) => current.map((node) => {
        if (node.id !== nodeId || node.type !== 'conditionNode') return node;
        const config = node.data.conditionConfig ?? createDefaultConditionConfig(node.id);
        return {
          ...node,
          data: {
            ...node.data,
            conditionConfig: {
              ...config,
              branches: [...config.branches, { id: `${node.id}-branch-${Date.now()}`, rules: [], match: 'all' }],
            },
          },
        };
      }));
    };

    window.addEventListener('sequence-board:add-node-after', handleOpenPicker);
    window.addEventListener('sequence-board:insert-node-on-edge', handleInsertPicker);
    window.addEventListener('sequence-board:add-condition-branch', handleAddConditionBranch);
    return () => {
      window.removeEventListener('sequence-board:add-node-after', handleOpenPicker);
      window.removeEventListener('sequence-board:insert-node-on-edge', handleInsertPicker);
      window.removeEventListener('sequence-board:add-condition-branch', handleAddConditionBranch);
    };
  }, [setNodes]);

  const createStart = useCallback(() => {
    const contactCount = selectedContactIds.length;
    const nodeSize = sequenceNodeBoxSizes.md;
    const labelRoom = 38;
    const centeredPosition = reactFlowRef.current?.screenToFlowPosition({
      x: window.innerWidth / 2 - nodeSize / 2,
      y: window.innerHeight / 2 - (nodeSize + labelRoom) / 2,
    }) ?? { x: 0, y: 0 };
    const title = startTitle.trim();
    const startConfig: SequenceStartConfig = {
      title,
      goal: { event: goalEvent, eligibleTriggerNodeIds: [] },
      audience: { kind: 'manual', contactIds: [...selectedContactIds], schema: mockContactSchema },
    };
    const nextNode: Node<FlowNodeData> = {
      id: `start-${Date.now()}`,
      type: 'startNode',
      position: centeredPosition,
      data: {
        label: title,
        goal: goalEvent,
        audience: `${contactCount} contacts`,
        draftName: title,
        preview: `${goalEvent} goal · ${contactCount} contacts`,
        design: defaultNodeDesigns.start,
        startConfig,
      },
      selected: true,
      draggable: true,
      dragHandle: '.sequence-node-drag-handle',
      connectable: true,
    };

    setNodes([nextNode]);
    setEdges([]);
    setPanelOpen(false);
  }, [goalEvent, selectedContactIds, setEdges, setNodes, startTitle]);

  const onContactToggle = useCallback((contactId: string) => {
    setSelectedContactIds((current) => current.includes(contactId)
      ? current.filter((selectedId) => selectedId !== contactId)
      : [...current, contactId]);
  }, []);

  const addNode = useCallback((type: NodeTypeOption) => {
    if (!picker) {
      setNodes((current) => [...current, createNode(type, current.length)]);
      return;
    }

    if (picker.edgeId) {
      const edge = edges.find((item) => item.id === picker.edgeId);
      const targetNode = nodes.find((node) => node.id === edge?.target);
      if (!edge || !targetNode) {
        setPicker(null);
        return;
      }

      const nextNode = createNode(type, nodes.length, { x: targetNode.position.x, y: targetNode.position.y });
      const downstream = new Set<string>();
      const queue = [edge.target];
      while (queue.length > 0) {
        const currentId = queue.shift();
        if (!currentId || downstream.has(currentId)) continue;
        downstream.add(currentId);
        edges.forEach((item) => {
          if (item.source === currentId) queue.push(item.target);
        });
      }

      setNodes((current) => [
        ...current.map((node) => downstream.has(node.id)
          ? { ...node, position: { ...node.position, x: node.position.x + BRANCH_COLUMN_GAP } }
          : node),
        { ...nextNode, selected: true },
      ]);
      setEdges((current) => [
        ...current.filter((item) => item.id !== edge.id),
        { ...edge, id: `edge-${edge.source}-${nextNode.id}`, target: nextNode.id },
        {
          id: `edge-${nextNode.id}-${edge.target}`,
          source: nextNode.id,
          target: edge.target,
          type: 'branchEdge',
          data: { ...(edge.data as Record<string, unknown> | undefined), label: undefined },
        },
      ]);
      setPicker(null);
      return;
    }

    const sourceNode = nodes.find((node) => node.id === picker.sourceNodeId);
    if (!sourceNode || !picker.sourceNodeId) {
      setPicker(null);
      return;
    }

    const sourceBodySize = getNodeBodySize(sourceNode);
    const conditionConfig = sourceNode.type === 'conditionNode'
      ? sourceNode.data.conditionConfig ?? createDefaultConditionConfig(sourceNode.id)
      : undefined;
    const isConditionBranch = Boolean(conditionConfig && picker.sourceHandleId);
    const sourceWidth = isConditionBranch
      ? sourceBodySize + conditionBranchColumnGap + conditionBranchChipWidth + 10
      : sourceBodySize;
    const branchIndex = conditionConfig?.branches.findIndex((branch) => branch.id === picker.sourceHandleId) ?? -1;
    const rowIndex = branchIndex >= 0 ? branchIndex : conditionConfig?.branches.length ?? 0;
    const rowCount = (conditionConfig?.branches.length ?? 0) + 1;
    const rowsHeight = rowCount * conditionBranchRowHeight + Math.max(0, rowCount - 1) * conditionBranchRowGap;
    const conditionContentHeight = Math.max(sourceBodySize, rowsHeight);
    const rowsTop = (conditionContentHeight - rowsHeight) / 2;
    const targetBodySize = sequenceNodeBoxSizes[type === 'wait' || type === 'exit' ? 'sm' : 'md'];
    const targetY = isConditionBranch
      ? sourceNode.position.y + rowsTop + rowIndex * (conditionBranchRowHeight + conditionBranchRowGap)
        + conditionBranchRowHeight / 2 - targetBodySize / 2
      : sourceNode.position.y;
    const nextNode = createNode(type, nodes.length, {
      x: sourceNode.position.x + sourceWidth + NODE_GAP,
      y: targetY,
    });
    const isElse = Boolean(conditionConfig && picker.sourceHandleId === conditionConfig.elseBranchId);
    const branchLabel = branchIndex >= 0
      ? conditionConfig?.branches[branchIndex]?.label ?? `Branch ${branchIndex + 1}`
      : isElse ? 'Else' : undefined;
    const nextEdge: Edge = {
      id: `edge-${sourceNode.id}-${nextNode.id}`,
      source: sourceNode.id,
      sourceHandle: picker.sourceHandleId,
      target: nextNode.id,
      type: 'branchEdge',
      animated: true,
      data: { tone: isElse ? 'muted' : 'default', ...(branchLabel ? { label: branchLabel } : {}) },
    };

    setNodes((current) => [...current, { ...nextNode, selected: true }]);
    setEdges((current) => [...current, nextEdge]);
    setPicker(null);
  }, [edges, nodes, picker, setEdges, setNodes]);

  const value: SequenceBoardContextValue = {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    isValidConnection,
    onFlowInit,
    hasStartNode,
    panelOpen,
    openStartSetup: () => setPanelOpen(true),
    closeStartSetup: () => setPanelOpen(false),
    goalEvent,
    startTitle,
    selectedContactIds,
    contacts: mockContacts,
    onTitleChange: setStartTitle,
    onGoalEventChange: setGoalEvent,
    onContactToggle,
    createStart,
    picker,
    addNode,
    closePicker: () => setPicker(null),
  };

  return <SequenceBoardContext.Provider value={value}>{children}</SequenceBoardContext.Provider>;
}

export function useSequenceBoard() {
  const context = useContext(SequenceBoardContext);
  if (!context) throw new Error('useSequenceBoard must be used within SequenceBoardProvider.');
  return context;
}
