'use client';

import React, { useCallback, useRef, useMemo } from 'react';
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  addEdge as xyflowAddEdge,
  useReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  type Connection,
  type Edge,
  type Node,
  Panel,
  type OnConnect,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { nodeTypes } from './nodes';
import { useWorkflowStore } from '@/stores/workflowStore';
import { useRuntimeStore } from '@/stores/runtimeStore';
import { cn } from '@/lib/utils';
import { NodeType } from '@/types';

interface FlowCanvasProps {
  className?: string;
}

export function FlowCanvas({ className }: FlowCanvasProps) {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition } = useReactFlow();
  
  const workflow = useWorkflowStore((state) => state.workflow);
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const setSelectedNodeId = useWorkflowStore((state) => state.setSelectedNodeId);
  const addNode = useWorkflowStore((state) => state.addNode);
  const updateNode = useWorkflowStore((state) => state.updateNode);
  const deleteNode = useWorkflowStore((state) => state.deleteNode);
  const addEdgeToStore = useWorkflowStore((state) => state.addEdge);
  const deleteEdge = useWorkflowStore((state) => state.deleteEdge);

  const nodeStatuses = useRuntimeStore((state) => state.nodeStatuses);
  const nodeErrors = useRuntimeStore((state) => state.nodeErrors);

  const initialNodes = useMemo(() => {
    return workflow.nodes.map((node) => ({
      ...node,
      type: node.type as NodeType,
      data: {
        ...node.data,
        status: nodeStatuses[node.id],
        error: nodeErrors[node.id],
      },
    }));
  }, [workflow.nodes, nodeStatuses, nodeErrors]);

  const initialEdges = useMemo(() => {
    return workflow.edges;
  }, [workflow.edges]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const onConnect: OnConnect = useCallback(
    (params: Connection) => {
      if (params.source && params.target) {
        addEdgeToStore(
          params.source, 
          params.target, 
          params.sourceHandle || undefined, 
          params.targetHandle || undefined
        );
      }
    },
    [addEdgeToStore]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const nodeType = event.dataTransfer.getData('application/reactflow');
      if (!nodeType) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      addNode(nodeType as NodeType, position);
    },
    [screenToFlowPosition, addNode]
  );

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      setSelectedNodeId(node.id);
    },
    [setSelectedNodeId]
  );

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, [setSelectedNodeId]);

  const onNodesDelete = useCallback(
    (deletedNodes: Node[]) => {
      deletedNodes.forEach((node) => deleteNode(node.id));
    },
    [deleteNode]
  );

  const onEdgesDelete = useCallback(
    (deletedEdges: Edge[]) => {
      deletedEdges.forEach((edge) => deleteEdge(edge.id));
    },
    [deleteEdge]
  );

  const onNodeDragStop = useCallback(
    (_: React.MouseEvent, node: Node) => {
      updateNode(node.id, { position: node.position });
    },
    [updateNode]
  );

  React.useEffect(() => {
    setNodes(initialNodes);
  }, [initialNodes, setNodes]);

  React.useEffect(() => {
    setEdges(initialEdges);
  }, [initialEdges, setEdges]);

  return (
    <div
      ref={reactFlowWrapper}
      className={cn('w-full h-full', className)}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onNodesDelete={onNodesDelete}
        onEdgesDelete={onEdgesDelete}
        onNodeDragStop={onNodeDragStop}
        fitView
        attributionPosition="bottom-right"
        snapToGrid
        snapGrid={[15, 15]}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#e2e8f0" />
        <Controls className="bg-white border border-gray-200 rounded-lg shadow-sm" />
        <MiniMap
          className="bg-white border border-gray-200 rounded-lg shadow-sm"
          nodeStrokeColor={(n) => {
            if (n.type === 'input') return '#10b981';
            if (n.type === 'output') return '#8b5cf6';
            if (n.type === 'agent') return '#3b82f6';
            if (n.type === 'condition') return '#f59e0b';
            if (n.type === 'transform') return '#ec4899';
            if (n.type === 'loop') return '#06b6d4';
            return '#94a3b8';
          }}
          nodeColor={(n) => {
            if (n.selected) return '#dbeafe';
            return '#ffffff';
          }}
        />
        
        <Panel position="top-left" className="bg-white/90 backdrop-blur-sm border border-gray-200 rounded-lg px-3 py-2 shadow-sm">
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <span className="font-medium">{workflow.name}</span>
            <span className="text-gray-400">|</span>
            <span>{workflow.nodes.length} nodes</span>
            <span className="text-gray-400">•</span>
            <span>{workflow.edges.length} edges</span>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}
