import React, { useState, useEffect, useRef } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Info, MessageSquare, Sparkles } from 'lucide-react';

export default function MindMap({ data, onAskAboutConcept, onExpandConcept }) {
  const containerRef = useRef(null);
  const dragOriginRef = useRef({ x: 0, y: 0 });
  const didDragRef = useRef(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [transform, setTransform] = useState({ x: 50, y: 50, zoom: 0.95 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);

  // Spanning tree DFS layout algorithm to ensure correct structure & no orphan nodes
  useEffect(() => {
    if (!data || !Array.isArray(data.nodes) || data.nodes.length === 0) {
      setNodes([]);
      setEdges([]);
      setSelectedNode(null);
      return;
    }

    const seenNodeIds = new Set();
    const rawNodes = data.nodes.filter(n => {
      if (!n || typeof n.id !== 'string' || !n.id.trim() || seenNodeIds.has(n.id)) {
        return false;
      }
      seenNodeIds.add(n.id);
      return true;
    });

    if (rawNodes.length === 0) {
      setNodes([]);
      setEdges([]);
      setSelectedNode(null);
      return;
    }

    const rawEdges = Array.isArray(data.edges) ? data.edges : [];

    // 1. Find root node
    let root = rawNodes.find(n => n.type === 'root') || rawNodes[0];

    // 2. Build undirected adjacency list to traverse graph starting from root
    const adj = {};
    rawNodes.forEach(n => { adj[n.id] = []; });
    rawEdges.forEach(e => {
      if (adj[e.source] && adj[e.target]) {
        adj[e.source].push(e.target);
        adj[e.target].push(e.source);
      }
    });

    // 3. Build spanning tree using DFS (avoids cycles, determines layout parent-child structure)
    const visited = new Set();
    const treeChildren = {};
    rawNodes.forEach(n => { treeChildren[n.id] = []; });

    const traverse = (nodeId) => {
      visited.add(nodeId);
      const neighbors = adj[nodeId] || [];
      neighbors.forEach(neighborId => {
        if (!visited.has(neighborId)) {
          treeChildren[nodeId].push(neighborId);
          traverse(neighborId);
        }
      });
    };

    // Traverse from root first
    traverse(root.id);

    // Attach any orphan nodes to the root to guarantee complete connectivity
    rawNodes.forEach(n => {
      if (!visited.has(n.id)) {
        treeChildren[root.id].push(n.id);
        traverse(n.id);
      }
    });

    // 4. Position nodes using DFS tree layout (leaf nodes get distributed vertically, parent nodes center)
    const positions = {};
    let nextY = 60; // vertical grid tracker
    const nodeSpacingY = 80; // vertical gap
    
    const layoutNode = (nodeId, depth) => {
      const children = treeChildren[nodeId] || [];
      const x = 120 + depth * 250; // horizontal separation
      
      if (children.length === 0) {
        // Leaf node
        positions[nodeId] = { x, y: nextY };
        nextY += nodeSpacingY;
      } else {
        // Layout children first
        children.forEach(childId => {
          layoutNode(childId, depth + 1);
        });
        
        // Parent Y is the average of its children's Y coordinates
        const firstChildY = positions[children[0]].y;
        const lastChildY = positions[children[children.length - 1]].y;
        const y = (firstChildY + lastChildY) / 2;
        positions[nodeId] = { x, y };
      }
    };

    // Run layout starting from root
    layoutNode(root.id, 0);

    // Map positioned nodes
    const positionedNodes = rawNodes.map(n => ({
      ...n,
      x: positions[n.id]?.x ?? 120,
      y: positions[n.id]?.y ?? 60
    }));

    setNodes(positionedNodes);

    // Rebuild edges based on spanning tree to guarantee no arrows are broken
    const treeEdges = [];
    Object.keys(treeChildren).forEach(parentId => {
      treeChildren[parentId].forEach(childId => {
        treeEdges.push({ source: parentId, target: childId });
      });
    });
    setEdges(treeEdges);
    
    // Set selected node to root by default
    setSelectedNode(positionedNodes.find(n => n.id === root.id) || positionedNodes[0]);
  }, [data]);

  // Handle zooming
  const handleZoom = (factor) => {
    setTransform(prev => {
      const newZoom = Math.max(0.3, Math.min(3, prev.zoom * factor));
      return { ...prev, zoom: newZoom };
    });
  };

  const handleReset = () => {
    setTransform({ x: 50, y: 50, zoom: 0.95 });
  };

  // Dragging handlers
  const handleMouseDown = (e) => {
    // Only drag if left click and clicking on canvas background, not on buttons/sidebar
    if (e.button !== 0 || e.target.closest('button') || e.target.closest('.mindmap-sidebar') || e.target.closest('.mindmap-controls')) return;
    didDragRef.current = false;
    dragOriginRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
    setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    if (Math.hypot(e.clientX - dragOriginRef.current.x, e.clientY - dragOriginRef.current.y) > 4) {
      didDragRef.current = true;
    }
    setTransform(prev => ({
      ...prev,
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    }));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Node styles configuration
  const getNodeColor = (type, isSelected) => {
    if (type === 'root') {
      return {
        fill: 'rgba(99, 102, 241, 0.25)',
        stroke: 'var(--primary)',
        glow: isSelected ? 'rgba(99, 102, 241, 0.8)' : 'rgba(99, 102, 241, 0.4)'
      };
    } else if (type === 'topic') {
      return {
        fill: 'rgba(168, 85, 247, 0.2)',
        stroke: 'var(--accent)',
        glow: isSelected ? 'rgba(168, 85, 247, 0.8)' : 'rgba(168, 85, 247, 0.3)'
      };
    } else {
      return {
        fill: 'rgba(16, 185, 129, 0.15)',
        stroke: 'var(--secondary)',
        glow: isSelected ? 'rgba(16, 185, 129, 0.8)' : 'rgba(16, 185, 129, 0.2)'
      };
    }
  };

  return (
    <div className="view-container no-padding" style={{ display: 'flex', flexDirection: 'row', height: '100%' }}>
      <div 
        ref={containerRef}
        className="mindmap-canvas-container"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <svg className="mindmap-svg">
          {/* Defs for gradients & shadows */}
          <defs>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Group containing all nodes/edges supporting zoom & pan */}
          <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.zoom})`}>
            {/* Draw Edges */}
            {edges.map((edge, idx) => {
              const sourceNode = nodes.find(n => n.id === edge.source);
              const targetNode = nodes.find(n => n.id === edge.target);
              
              if (!sourceNode || !targetNode) return null;

              const isHighlighted = 
                (selectedNode && (selectedNode.id === edge.source || selectedNode.id === edge.target)) ||
                (hoveredNode && (hoveredNode.id === edge.source || hoveredNode.id === edge.target));

              // Create smooth curved Bezier paths connecting exactly to card edges
              const sourceWidth = sourceNode.type === 'root' ? 180 : sourceNode.type === 'topic' ? 160 : 140;
              const targetWidth = targetNode.type === 'root' ? 180 : targetNode.type === 'topic' ? 160 : 140;

              const startX = sourceNode.x + sourceWidth / 2;
              const startY = sourceNode.y;
              const endX = targetNode.x - targetWidth / 2;
              const endY = targetNode.y;
              const cpX1 = startX + (endX - startX) / 2;
              const cpY1 = startY;
              const cpX2 = startX + (endX - startX) / 2;
              const cpY2 = endY;

              return (
                <path
                  key={`edge-${idx}`}
                  d={`M ${startX} ${startY} C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${endX} ${endY}`}
                  className={`edge-path ${isHighlighted ? 'highlighted' : ''}`}
                />
              );
            })}

            {/* Draw Nodes */}
            {nodes.map((node) => {
              const isSelected = selectedNode && selectedNode.id === node.id;
              const isHovered = hoveredNode && hoveredNode.id === node.id;
              const colors = getNodeColor(node.type, isSelected);
              const nodeLabel = typeof node.label === 'string' && node.label ? node.label : 'Untitled';

              // Dimensions depending on level
              const width = node.type === 'root' ? 180 : node.type === 'topic' ? 160 : 140;
              const height = node.type === 'root' ? 50 : node.type === 'topic' ? 44 : 38;

              return (
                <g 
                  key={node.id} 
                  transform={`translate(${node.x}, ${node.y})`}
                  className="node-group"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (didDragRef.current) {
                      didDragRef.current = false;
                      return;
                    }
                    setSelectedNode(node);
                  }}
                  onMouseEnter={() => setHoveredNode(node)}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  {/* Node box shadow/glow */}
                  {(isSelected || isHovered) && (
                    <rect
                      x={-width/2}
                      y={-height/2}
                      width={width}
                      height={height}
                      rx={node.type === 'root' ? 12 : 8}
                      fill="none"
                      stroke={colors.stroke}
                      strokeWidth={3}
                      filter="url(#glow)"
                      opacity={isHovered && !isSelected ? 0.5 : 1}
                      style={{ pointerEvents: 'none' }}
                    />
                  )}

                  {/* Node Card background */}
                  <rect
                    x={-width/2}
                    y={-height/2}
                    width={width}
                    height={height}
                    rx={node.type === 'root' ? 12 : 8}
                    fill={colors.fill}
                    stroke={colors.stroke}
                    strokeWidth={2}
                    className="node-rect"
                  />

                  {/* Node Label Text */}
                  <text
                    className={`node-text ${node.type === 'detail' ? 'node-text-detail' : ''}`}
                    textAnchor="middle"
                    dy=".35em"
                  >
                    {nodeLabel.length > 20 ? `${nodeLabel.substring(0, 18)}...` : nodeLabel}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Zoom controls floating */}
        <div className="mindmap-controls">
          <button className="mindmap-control-btn" onClick={() => handleZoom(1.15)} title="Zoom In">
            <ZoomIn size={18} />
          </button>
          <button className="mindmap-control-btn" onClick={() => handleZoom(0.85)} title="Zoom Out">
            <ZoomOut size={18} />
          </button>
          <button className="mindmap-control-btn" onClick={handleReset} title="Reset View">
            <Maximize2 size={18} />
          </button>
        </div>
      </div>

      {/* Details Side Drawer */}
      <div className="mindmap-sidebar glass-panel" style={{ borderLeft: '1px solid var(--border-color)', borderRadius: '0' }}>
        {selectedNode ? (() => {
          const selectedLabel = typeof selectedNode.label === 'string' && selectedNode.label.trim() ? selectedNode.label : 'Untitled';
          const selectedType = selectedNode.type || 'detail';
          return (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Concept Details</h3>
              <span className={`flashcard-tag`} style={{ 
                background: selectedType === 'root' ? 'rgba(99, 102, 241, 0.1)' : selectedType === 'topic' ? 'rgba(168, 85, 247, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                color: selectedType === 'root' ? 'var(--primary)' : selectedType === 'topic' ? 'var(--accent)' : 'var(--secondary)',
                border: `1px solid ${selectedType === 'root' ? 'rgba(99, 102, 241, 0.2)' : selectedType === 'topic' ? 'rgba(168, 85, 247, 0.2)' : 'rgba(16, 185, 129, 0.2)'}`
              }}>
                {selectedType}
              </span>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1 }}>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Name</span>
                <p style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: '2px', color: 'var(--text-primary)' }}>{selectedLabel}</p>
              </div>

              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Description / Context</span>
                <p style={{ fontSize: '0.95rem', lineHeight: '1.6', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  {selectedNode.description || 'No description generated for this concept node.'}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
              {onExpandConcept && (
                <button 
                  className="btn btn-accent"
                  style={{ width: '100%' }}
                  onClick={() => onExpandConcept(selectedNode.id, selectedLabel)}
                >
                  <Sparkles size={16} />
                  Deep Dive (Expand Node)
                </button>
              )}
              
              <button 
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => onAskAboutConcept(selectedLabel)}
              >
                <MessageSquare size={16} />
                Ask AI about this
              </button>
            </div>
          </>
          );
        })() : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', textAlign: 'center', gap: '10px' }}>
            <Info size={32} />
            <p>Click any concept node in the Mind Map to see its definition and details.</p>
          </div>
        )}
      </div>
    </div>
  );
}
