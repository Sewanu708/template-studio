import { Position, type Node, type NodeProps } from '@xyflow/react';
import { DesignNode } from '../components/design-node';

export function ConditionNode(props: NodeProps<Node>) {
  return <DesignNode {...props} nodeType="condition" sourcePosition={Position.Right} targetPosition={Position.Left} />;
}
