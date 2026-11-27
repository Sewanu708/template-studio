import { Position, type Node, type NodeProps } from '@xyflow/react';
import { DesignNode } from '../components/design-node';

export function EmailNode(props: NodeProps<Node>) {
  return <DesignNode {...props} nodeType="email" sourcePosition={Position.Right} targetPosition={Position.Left} />;
}
