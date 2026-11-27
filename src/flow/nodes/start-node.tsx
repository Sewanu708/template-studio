import { Position, type Node, type NodeProps } from '@xyflow/react';
import { DesignNode } from '../components/design-node';

export function StartNode(props: NodeProps<Node>) {
  return <DesignNode {...props} nodeType="start" hasTarget={false} sourcePosition={Position.Right} />;
}
