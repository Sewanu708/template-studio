import { Position, type Node, type NodeProps } from '@xyflow/react';
import { DesignNode } from '../components/design-node';

export function SmsNode(props: NodeProps<Node>) {
  return <DesignNode {...props} nodeType="sms" sourcePosition={Position.Right} targetPosition={Position.Left} />;
}
