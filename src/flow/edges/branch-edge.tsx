import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from '@xyflow/react';
import type { MouseEvent } from 'react';
import { edgeToneColors, sequenceBoardTheme } from '../theme';
import type { EdgeTone } from '../types';

export type BranchEdgeData = {
  tone?: EdgeTone;
  label?: string;
};

export function SequenceEdgeMarkers() {
  return (
    <svg
      aria-hidden="true"
      width="1"
      height="1"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0 }}
    >
      <defs>
        {Object.entries(edgeToneColors).map(([tone, color]) => (
          <marker
            key={tone}
            id={`sequence-arrow-${tone}`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
            markerUnits="strokeWidth"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
          </marker>
        ))}
      </defs>
    </svg>
  );
}

export function BranchEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  id,
  selected,
  animated,
  source,
  target,
}: EdgeProps) {
  const tone = ((data as BranchEdgeData | undefined)?.tone ?? 'default') as keyof typeof edgeToneColors;
  const color = selected
    ? edgeToneColors.selected
    : tone === 'default'
      ? edgeToneColors.default
      : edgeToneColors[tone] ?? sequenceBoardTheme.border;
  const strokeWidth = selected ? 3.2 : 2.6;
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    curvature: 0.28,
  });

  const markerTone = selected ? 'selected' : tone;

  const labelText = (data as BranchEdgeData | undefined)?.label ?? `Next · ${source ?? target}`;
  const labelVisible = Boolean((data as BranchEdgeData | undefined)?.label);
  const openInsertPicker = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    window.dispatchEvent(
      new CustomEvent('sequence-board:insert-node-on-edge', {
        detail: { edgeId: id, x: event.clientX, y: event.clientY },
      }),
    );
  };

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={`url(#sequence-arrow-${markerTone})`}
        className={animated ? 'sequence-flow-edge sequence-flow-edge--animated' : 'sequence-flow-edge'}
        interactionWidth={20}
        style={{
          stroke: color,
          strokeWidth,
          strokeDasharray: animated ? '7 11' : undefined,
        }}
      />
      {labelVisible ? (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY - (labelVisible ? 22 : 0)}px)`,
              fontSize: 11,
              lineHeight: 1.2,
              color,
              fontWeight: 700,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              background: sequenceBoardTheme.surface,
              border: `1px solid ${color}`,
              borderRadius: 999,
              padding: '4px 8px',
              boxShadow: '0 2px 6px rgb(18 20 22 / 10%)',
            }}
          >
            {labelText}
          </div>
        </EdgeLabelRenderer>
      ) : null}
      <EdgeLabelRenderer>
        <button
          type="button"
          aria-label="Insert node here"
          className="nodrag nopan"
          onClick={openInsertPicker}
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
            width: 24,
            height: 24,
            display: 'grid',
            placeItems: 'center',
            padding: 0,
            border: `1px solid ${sequenceBoardTheme.border}`,
            borderRadius: 8,
            background: sequenceBoardTheme.surface,
            color: sequenceBoardTheme.primary,
            fontSize: 18,
            lineHeight: 1,
            cursor: 'pointer',
            boxShadow: '0 4px 10px rgb(0 64 61 / 10%)',
          }}
        >
          +
        </button>
      </EdgeLabelRenderer>
    </>
  );
}
