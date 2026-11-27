import type { CSSProperties } from 'react';

export type NodeTypeOption = 'start' | 'email' | 'sms' | 'wait' | 'condition' | 'exit';

export type NodeAddMenuProps = {
  onAddNode: (type: NodeTypeOption) => void;
  onClose?: () => void;
  position?: { x: number; y: number };
  excludeTypes?: NodeTypeOption[];
};

const buttonStyle: CSSProperties = {
  border: '1px solid #E9ECEF',
  borderRadius: 10,
  background: '#FFFFFF',
  color: '#121416',
  padding: '10px 12px',
  fontWeight: 600,
  cursor: 'pointer',
};

const nodeTypeLabels: Record<NodeTypeOption, string> = {
  start: 'Start',
  email: 'Email',
  sms: 'SMS',
  wait: 'Wait',
  condition: 'Condition',
  exit: 'Exit',
};

export function NodeAddMenu({ onAddNode, onClose, position, excludeTypes = [] }: NodeAddMenuProps) {
  return (
    <div
      className="nodrag nopan"
      style={{
        position: 'absolute',
        left: position ? position.x : 20,
        top: position ? position.y : undefined,
        bottom: position ? undefined : 20,
        zIndex: 6,
        width: 210,
        padding: 12,
        borderRadius: 16,
        background: 'rgba(255,255,255,0.9)',
        border: '1px solid #E9ECEF',
        boxShadow: '0 18px 36px rgba(0, 64, 61, 0.08)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#495057', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          Add node
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#495057',
              cursor: 'pointer',
              fontSize: 16,
              lineHeight: 1,
              padding: 0,
            }}
          >
            ×
          </button>
        ) : null}
      </div>
      <div style={{ display: 'grid', gap: 8 }}>
        {(Object.keys(nodeTypeLabels) as NodeTypeOption[])
          .filter((type) => !excludeTypes.includes(type))
          .map((type) => (
            <button key={type} type="button" onClick={() => onAddNode(type)} style={buttonStyle}>
              {nodeTypeLabels[type]}
            </button>
          ))}
      </div>
    </div>
  );
}
