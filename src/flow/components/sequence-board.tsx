import { Controls, ReactFlow, type Edge, type Node } from '@xyflow/react';
import { BranchEdge, SequenceEdgeMarkers } from '../edges/branch-edge';
import { FlowGridBackground } from '../flow-grid-background';
import { NodeAddMenu } from './node-add-menu';
import { SequenceBoardProvider, type FlowNodeData, useSequenceBoard } from './sequence-board-provider';
import { StartSetupPanel } from './start-setup-panel';
import { ConditionNode } from '../nodes/condition-node';
import { EmailNode } from '../nodes/email-node';
import { ExitNode } from '../nodes/exit-node';
import { SmsNode } from '../nodes/sms-node';
import { StartNode } from '../nodes/start-node';
import { WaitNode } from '../nodes/wait-node';

export type { FlowNodeData } from './sequence-board-provider';

const nodeTypes = {
  startNode: StartNode,
  emailNode: EmailNode,
  smsNode: SmsNode,
  waitNode: WaitNode,
  conditionNode: ConditionNode,
  exitNode: ExitNode,
};

const edgeTypes = {
  branchEdge: BranchEdge,
};

function SequenceBoardCanvas() {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    isValidConnection,
    onFlowInit,
    hasStartNode,
    panelOpen,
    openStartSetup,
    closeStartSetup,
    goalEvent,
    startTitle,
    selectedContactIds,
    contacts,
    onTitleChange,
    onGoalEventChange,
    onContactToggle,
    createStart,
    picker,
    addNode,
    closePicker,
  } = useSequenceBoard();

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100vh',
        background: '#fafafa',
        overflow: 'hidden',
      }}
    >
      <div style={{ position: 'absolute', inset: 0 }}>
        <FlowGridBackground />
      </div>
      <SequenceEdgeMarkers />

      <ReactFlow<Node<FlowNodeData>, Edge>
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onInit={onFlowInit}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        nodesDraggable
        fitView
        fitViewOptions={{ padding: 0.2 }}
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{ type: 'branchEdge', animated: true }}
        minZoom={0.45}
        maxZoom={1.5}
        style={{ background: 'transparent' }}
      >
        <Controls position="bottom-right" />
      </ReactFlow>

      {!hasStartNode ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            zIndex: 5,
          }}
        >
          <button
            type="button"
            onClick={openStartSetup}
            style={{
              pointerEvents: 'auto',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              border: '1px dashed #00403D',
              borderRadius: 8,
              background: 'rgba(255,255,255,0.62)',
              color: '#00403D',
              padding: '10px 14px',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 8px 18px rgba(0, 64, 61, 0.08)',
              backdropFilter: 'blur(8px)',
            }}
          >
            + Add Start
          </button>
        </div>
      ) : null}

      {picker ? (
        <NodeAddMenu
          position={picker.position}
          onAddNode={addNode}
          onClose={closePicker}
          excludeTypes={picker.edgeId ? ['start', 'exit'] : ['start']}
        />
      ) : null}

      {panelOpen ? (
        <StartSetupPanel
          title={startTitle}
          goalEvent={goalEvent}
          contacts={contacts}
          selectedContactIds={selectedContactIds}
          onTitleChange={onTitleChange}
          onGoalEventChange={onGoalEventChange}
          onContactToggle={onContactToggle}
          onCreate={createStart}
          onClose={closeStartSetup}
        />
      ) : null}
    </div>
  );
}

export function SequenceBoard() {
  return (
    <SequenceBoardProvider>
      <SequenceBoardCanvas />
    </SequenceBoardProvider>
  );
}

export default SequenceBoard;