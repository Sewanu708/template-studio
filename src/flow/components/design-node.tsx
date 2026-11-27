import { Handle, Position, useNodeConnections, type Node, type NodeProps } from '@xyflow/react';
import { useState, type MouseEvent } from 'react';
import {
  conditionBranchAddHeight,
  conditionBranchChipWidth,
  conditionBranchColumnGap,
  conditionBranchRowGap,
  conditionBranchRowHeight,
  createDefaultConditionConfig,
  defaultNodeDesigns,
  sequenceNodeBoxSizes,
} from '../constants';
import { SequenceBoardIcon } from '../icons';
import { edgeToneColors, nodeToneStyles, sequenceBoardTheme } from '../theme';
import type { ConditionBranch, ConditionConfig, NodeDesign, SequenceNodeType } from '../types';

type DesignNodeData = {
  label?: string;
  title?: string;
  preview?: string;
  description?: string;
  design?: NodeDesign;
  conditionConfig?: ConditionConfig;
};

type DesignNodeProps = NodeProps<Node<DesignNodeData>> & {
  nodeType: SequenceNodeType;
  sourcePosition?: Position;
  targetPosition?: Position;
  hasTarget?: boolean;
  hasSource?: boolean;
};

function getSummary(data: DesignNodeData) {
  return data.title ?? data.label ?? 'Untitled';
}

function getPreview(data: DesignNodeData) {
  return data.preview ?? data.description;
}

function openNodePicker(
  event: MouseEvent<HTMLButtonElement>,
  sourceNodeId: string,
  sourceHandleId?: string,
) {
  window.dispatchEvent(
    new CustomEvent('sequence-board:add-node-after', {
      detail: {
        sourceNodeId,
        sourceHandleId,
        x: event.clientX,
        y: event.clientY,
      },
    }),
  );
}

function openAddBranch(event: MouseEvent<HTMLButtonElement>, nodeId: string) {
  event.stopPropagation();
  window.dispatchEvent(new CustomEvent('sequence-board:add-condition-branch', { detail: { nodeId } }));
}

function getBranchSummary(branch: ConditionBranch) {
  if (branch.label?.trim()) return branch.label;
  const firstRule = branch.rules[0];
  if (!firstRule) return 'Needs a rule';
  const value = firstRule.value === undefined ? '' : ` ${String(firstRule.value)}`;
  return `${firstRule.fieldId} ${firstRule.operator}${value}`;
}

export function DesignNode({
  id,
  data,
  selected,
  nodeType,
  sourcePosition = Position.Right,
  targetPosition = Position.Left,
  hasTarget = true,
  hasSource = true,
}: DesignNodeProps) {
  const [hovered, setHovered] = useState(false);
  const outgoing = useNodeConnections({ handleType: 'source' });
  const showAdd = hasSource && outgoing.length === 0;
  const design = { ...defaultNodeDesigns[nodeType], ...data.design };
  const tone = design.tone ?? defaultNodeDesigns[nodeType].tone ?? 'email';
  const colors = nodeToneStyles[tone];
  const size = sequenceNodeBoxSizes[design.boxSize ?? 'md'];
  const isCondition = nodeType === 'condition';
  const isTerminator = nodeType === 'start' || nodeType === 'exit';
  const bodyWidth = isTerminator ? Math.round(size * 1.35) : size;
  const conditionConfig = isCondition ? data.conditionConfig ?? createDefaultConditionConfig(id) : undefined;
  const conditionRows = conditionConfig
    ? [
        ...conditionConfig.branches.map((branch, index) => ({
          id: branch.id,
          label: getBranchSummary(branch),
          order: index + 1,
          isElse: false,
        })),
        { id: conditionConfig.elseBranchId, label: 'Else', order: null, isElse: true },
      ]
    : [];
  const conditionRowsHeight = conditionRows.length * conditionBranchRowHeight
    + Math.max(0, conditionRows.length - 1) * conditionBranchRowGap;
  const conditionContentHeight = Math.max(size, conditionRowsHeight);
  const conditionBodyTop = (conditionContentHeight - size) / 2;
  const conditionRowsTop = (conditionContentHeight - conditionRowsHeight) / 2;
  const conditionNodeWidth = size + conditionBranchColumnGap + conditionBranchChipWidth + 10;
  const conditionNodeHeight = conditionContentHeight + conditionBranchAddHeight + 32;
  const shouldShowSummary = true;
  const shouldShowPreview = design.density === 'preview' && Boolean(getPreview(data));
  const labelWidth = Math.max(128, bodyWidth);

  return (
    <div
      style={{
        position: 'relative',
        width: isCondition ? conditionNodeWidth : bodyWidth,
        height: isCondition ? conditionNodeHeight : undefined,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: isCondition ? 0 : 7,
      }}
      className="sequence-node-drag-handle"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        style={{
          position: isCondition ? 'absolute' : 'relative',
          width: isCondition ? conditionNodeWidth : bodyWidth,
          height: isCondition ? conditionContentHeight : size,
          top: isCondition ? 0 : undefined,
          left: 0,
        }}
      >
        {hasTarget ? (
          <Handle
            type="target"
            position={targetPosition}
            style={{
              width: 11,
              height: 11,
              left: -6,
              top: isCondition ? conditionBodyTop + size / 2 : '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'all',
              border: `1px solid ${sequenceBoardTheme.border}`,
              background: sequenceBoardTheme.surface,
              boxShadow: '0 1px 2px rgb(0 64 61 / 10%)',
            }}
          />
        ) : null}
        <div
          aria-label={`${nodeType} node`}
          style={{
            width: bodyWidth,
            height: size,
            position: isCondition ? 'absolute' : undefined,
            left: 0,
            top: isCondition ? conditionBodyTop : undefined,
            display: 'grid',
            placeItems: 'center',
           borderRadius: nodeType === 'start' ? '999px 98px 98px 999px' : nodeType === 'exit' ? '98px 999px 999px 98px' : 8,
            clipPath: isCondition ? 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)' : undefined,
            background: colors.background,
            border: `1px solid ${selected ? sequenceBoardTheme.accent : colors.border}`,
            boxShadow: isCondition
              ? 'none'
              : selected
                ? '0 0 0 3px rgb(208 113 1 / 18%), 0 8px 18px rgb(0 64 61 / 10%)'
                : hovered
                  ? '0 8px 18px rgb(0 64 61 / 10%)'
                  : '0 1px 2px rgb(0 64 61 / 8%)',
            filter: isCondition
              ? selected
                ? `drop-shadow(0 0 3px ${sequenceBoardTheme.accent}) drop-shadow(0 8px 8px rgb(0 64 61 / 10%))`
                : hovered
                  ? 'drop-shadow(0 8px 8px rgb(0 64 61 / 10%))'
                  : 'drop-shadow(0 1px 2px rgb(0 64 61 / 8%))'
              : undefined,
            transition: 'border-color 120ms ease, box-shadow 120ms ease, transform 120ms ease',
            transform: hovered ? 'translateY(-1px)' : 'translateY(0)',
          }}
        >
          <SequenceBoardIcon
            name={design.icon ?? defaultNodeDesigns[nodeType].icon ?? 'WorkflowIcon'}
            size={32}
            color={colors.icon}
            variant={design.iconVariant ?? 'Linear'}
          />
        </div>

        {hasSource ? (
          <>
            {isCondition ? (
              conditionRows.map((row, index) => {
                const rowTop = conditionRowsTop + index * (conditionBranchRowHeight + conditionBranchRowGap);
                const hasConnection = outgoing.some((connection) => connection.sourceHandle === row.id);
                const rowColor = row.isElse ? edgeToneColors.muted : edgeToneColors.default;

                return (
                  <div
                    key={row.id}
                    style={{
                      position: 'absolute',
                      top: rowTop,
                      left: size + conditionBranchColumnGap,
                      width: conditionBranchChipWidth,
                      height: conditionBranchRowHeight,
                      display: 'grid',
                      gridTemplateColumns: row.isElse ? '1fr 30px' : '24px minmax(0, 1fr) 30px',
                      alignItems: 'center',
                      gap: 7,
                      padding: '0 8px',
                      border: `1px solid ${row.isElse ? '#D8DEE2' : '#C9D4D8'}`,
                      borderRadius: 999,
                      background: row.isElse ? '#F3F5F6' : '#FFFFFF',
                      color: row.isElse ? sequenceBoardTheme.textMuted : sequenceBoardTheme.textStrong,
                    }}
                  >
                    {row.order !== null ? (
                      <span
                        aria-label={`Branch ${row.order}`}
                        style={{
                          display: 'grid',
                          placeItems: 'center',
                          width: 20,
                          height: 20,
                          borderRadius: 999,
                          background: '#E8EEF0',
                          color: '#35515A',
                          fontSize: 10,
                          fontWeight: 700,
                        }}
                      >
                        {row.order}
                      </span>
                    ) : null}
                    <span
                      title={row.label}
                      style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 11, fontWeight: 600 }}
                    >
                      {row.label}
                    </span>
                    {hasConnection ? <span /> : (
                      <button
                        type="button"
                        aria-label={`Add node to ${row.isElse ? 'Else' : `branch ${row.order}`}`}
                        className="nodrag nopan"
                        onClick={(event) => openNodePicker(event, id, row.id)}
                        style={{
                          width: 24,
                          height: 24,
                          display: 'grid',
                          placeItems: 'center',
                          border: 'none',
                          borderRadius: 999,
                          background: 'transparent',
                          color: rowColor,
                          cursor: 'pointer',
                          fontSize: 17,
                          lineHeight: 1,
                          padding: 0,
                        }}
                      >
                        +
                      </button>
                    )}
                    <Handle
                      type="source"
                      id={row.id}
                      position={Position.Right}
                      style={{
                        width: 12,
                        height: 12,
                        left: conditionBranchChipWidth - 5,
                        top: conditionBranchRowHeight / 2 - 6,
                        right: 'auto',
                        transform: 'none',
                        border: `2px solid ${rowColor}`,
                        background: sequenceBoardTheme.surface,
                        pointerEvents: 'all',
                        zIndex: 3,
                      }}
                    />
                  </div>
                );
              })
            ) : showAdd ? (
              <>
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: size / 2,
                    left: bodyWidth,
                    width: 42,
                    height: 3,
                    background: edgeToneColors.default,
                    transform: 'translateY(-50%)',
                    borderRadius: 999,
                  }}
                />
                <button
                  type="button"
                  aria-label={`Add node after ${getSummary(data)}`}
                  className="nodrag nopan"
                  onClick={(event) => openNodePicker(event, id)}
                  style={{
                    position: 'absolute',
                    top: size / 2,
                    left: bodyWidth + 42,
                    width: 32,
                    height: 32,
                    display: 'grid',
                    placeItems: 'center',
                    border: `1px solid ${sequenceBoardTheme.border}`,
                    borderRadius: 8,
                    background: sequenceBoardTheme.surface,
                    color: sequenceBoardTheme.primary,
                    cursor: 'pointer',
                    fontSize: 22,
                    lineHeight: 1,
                    padding: 0,
                    boxShadow: '0 6px 16px rgb(0 64 61 / 12%)',
                    transform: 'translateY(-50%)',
                  }}
                >
                  +
                </button>
              </>
            ) : null}
            {isCondition ? (
              <button
                type="button"
                className="nodrag nopan"
                onClick={(event) => openAddBranch(event, id)}
                style={{
                  position: 'absolute',
                  top: conditionContentHeight + 2,
                  left: size + conditionBranchColumnGap,
                  width: conditionBranchChipWidth,
                  height: conditionBranchAddHeight,
                  border: '1px dashed #C9D4D8',
                  borderRadius: 6,
                  background: 'transparent',
                  color: sequenceBoardTheme.textSubtle,
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                + Add branch
              </button>
            ) : null}
            {!isCondition ? (
              <Handle
                type="source"
                position={sourcePosition}
                style={{
                  width: 14,
                  height: 14,
                  right: -8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  pointerEvents: 'all',
                  zIndex: 3,
                }}
              />
            ) : null}
          </>
        ) : null}
      </div>

      {shouldShowSummary ? (
        <div
          style={{
            position: isCondition ? 'absolute' : 'relative',
            top: isCondition ? conditionContentHeight + conditionBranchAddHeight + 6 : undefined,
            left: isCondition ? (size - labelWidth) / 2 : undefined,
            width: labelWidth,
            textAlign: 'center',
            color: sequenceBoardTheme.textStrong,
            pointerEvents: 'none',
          }}
        >
            <div style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.25 }}>{getSummary(data)}</div>
          {shouldShowPreview ? (
            <div
              style={{
                marginTop: 4,
                fontSize: 11,
                lineHeight: 1.35,
                color: sequenceBoardTheme.textMuted,
              }}
            >
              {getPreview(data)}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
