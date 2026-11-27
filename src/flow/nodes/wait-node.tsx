import { Position, type Node, type NodeProps } from '@xyflow/react';
import { DesignNode } from '../components/design-node';

export function WaitNode(props: NodeProps<Node>) {
  return <DesignNode {...props} nodeType="wait" sourcePosition={Position.Right} targetPosition={Position.Left} />;
}
