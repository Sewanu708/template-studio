import { Panel } from '@xyflow/react';

export type FlowToolbarProps = {
  onAddStart: () => void;
};

export function FlowToolbar({ onAddStart }: FlowToolbarProps) {
  return (
    <Panel position="top-left">
      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          padding: '10px 12px',
          borderRadius: 12,
          background: 'rgba(255,255,255,0.9)',
          border: '1px solid #E9ECEF',
          boxShadow: '0 6px 22px rgba(15, 25, 30, 0.08)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <button
          type="button"
          onClick={onAddStart}
          style={{
            border: 'none',
            borderRadius: 10,
            background: '#00403D',
            color: '#fff',
            fontWeight: 600,
            padding: '8px 12px',
            cursor: 'pointer',
          }}
        >
          + Add Start
        </button>
      </div>
    </Panel>
  );
}
