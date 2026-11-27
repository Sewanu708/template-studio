import { Position, type Node, type NodeProps } from '@xyflow/react';
import { DesignNode } from '../components/design-node';

export function ExitNode(props: NodeProps<Node>) {
  return <DesignNode {...props} nodeType="exit" hasSource={false} sourcePosition={Position.Right} targetPosition={Position.Left} />;
}
