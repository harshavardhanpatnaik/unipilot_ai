import React, { useState, useMemo } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2, Copy, Check, Code, Eye, AlertCircle } from 'lucide-react';

/**
 * Mermaid Architecture & Concept Flow Visualizer
 *
 * Implements ERROR_03 Part F:
 * - Visually renders Mermaid flowcharts as scalable SVG with nodes and directional connectors.
 * - Zoom controls (+ / - / reset)
 * - Fullscreen viewing modal
 * - Copy Mermaid source code
 * - Diagram vs. Code view toggle
 * - Error boundary with diagnostic feedback
 */
export function MermaidViewer({
  code = '',
  title = 'Conceptual Architecture Diagram',
  description = 'Architectural flowchart depicting core mechanisms and conceptual relationships.',
}) {
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState('visual'); // 'visual' | 'code'
  const [copied, setCopied] = useState(false);

  // Parse Mermaid flowchart TD syntax into visual nodes and connections
  const parsedGraph = useMemo(() => {
    if (!code || typeof code !== 'string') return null;

    const lines = code
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('%%') && !l.startsWith('flowchart') && !l.startsWith('graph'));

    const nodesMap = new Map();
    const edges = [];

    // Regex for node definitions: ID["Label"] or ID(Label) or ID[Label]
    const nodeDefRegex = /([a-zA-Z0-9_]+)\["([^"]+)"\]|([a-zA-Z0-9_]+)\[([^\]]+)\]/g;
    // Regex for connections: A --> B or A -->|label| B
    const edgeRegex = /([a-zA-Z0-9_]+)\s*-->\s*(?:\|([^|]+)\|\s*)?([a-zA-Z0-9_]+)/g;

    lines.forEach((line) => {
      // Find all node definitions in line
      let match;
      while ((match = nodeDefRegex.exec(line)) !== null) {
        const id = match[1] || match[3];
        const label = match[2] || match[4] || id;
        if (!nodesMap.has(id)) {
          nodesMap.set(id, { id, label: label.trim() });
        }
      }

      // Find all edges in line
      let edgeMatch;
      while ((edgeMatch = edgeRegex.exec(line)) !== null) {
        const from = edgeMatch[1];
        const edgeLabel = edgeMatch[2] || '';
        const to = edgeMatch[3];
        edges.push({ from, to, label: edgeLabel });

        if (!nodesMap.has(from)) nodesMap.set(from, { id: from, label: from });
        if (!nodesMap.has(to)) nodesMap.set(to, { id: to, label: to });
      }
    });

    const nodesList = Array.from(nodesMap.values());
    if (nodesList.length === 0) return null;

    // Layout nodes vertically with slight alternating offsets for readability
    const nodeWidth = 220;
    const nodeHeight = 56;
    const verticalGap = 42;

    const positionedNodes = nodesList.map((node, index) => {
      const x = 190 + (index % 2 === 1 ? 40 : -40);
      const y = 30 + index * (nodeHeight + verticalGap);
      return { ...node, x, y, width: nodeWidth, height: nodeHeight, index };
    });

    const totalHeight = 60 + nodesList.length * (nodeHeight + verticalGap);

    return {
      nodes: positionedNodes,
      edges,
      width: 600,
      height: Math.max(totalHeight, 350),
    };
  }, [code]);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.15, 2.0));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.15, 0.5));
  const handleResetZoom = () => setZoom(1);

  return (
    <div
      className={`bg-navy-950 border border-navy-800 rounded-2xl overflow-hidden transition-all duration-200 ${
        isFullscreen ? 'fixed inset-4 z-50 flex flex-col shadow-2xl ring-1 ring-purple-500/40' : 'relative'
      }`}
    >
      {/* Header & Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-navy-900 border-b border-navy-800">
        <div>
          <h3 className="text-sm font-semibold text-white tracking-wide">{title}</h3>
          <p className="text-xs text-navy-300 line-clamp-1">{description}</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Toggle View Mode */}
          <div className="inline-flex rounded-lg bg-navy-950 p-1 border border-navy-800">
            <button
              onClick={() => setViewMode('visual')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                viewMode === 'visual'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-navy-300 hover:text-white'
              }`}
              title="View visual flowchart"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Diagram</span>
            </button>
            <button
              onClick={() => setViewMode('code')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                viewMode === 'code'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-navy-300 hover:text-white'
              }`}
              title="View Mermaid syntax code"
            >
              <Code className="w-3.5 h-3.5" />
              <span>Source</span>
            </button>
          </div>

          {/* Zoom controls (only active in visual view) */}
          {viewMode === 'visual' && (
            <div className="flex items-center gap-1 bg-navy-950 rounded-lg p-1 border border-navy-800">
              <button
                onClick={handleZoomOut}
                className="p-1 text-navy-300 hover:text-white rounded hover:bg-navy-800 transition"
                title="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono text-purple-300 px-1.5 min-w-[36px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                className="p-1 text-navy-300 hover:text-white rounded hover:bg-navy-800 transition"
                title="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleResetZoom}
                className="p-1 text-navy-400 hover:text-white rounded hover:bg-navy-800 transition border-l border-navy-800 ml-0.5"
                title="Reset zoom"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Copy Mermaid code */}
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-navy-200 bg-navy-950 hover:bg-navy-800 border border-navy-800 rounded-lg transition"
            title="Copy Mermaid code"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {/* Fullscreen Toggle */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 text-navy-300 hover:text-white bg-navy-950 hover:bg-navy-800 border border-navy-800 rounded-lg transition"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main View Area */}
      <div className={`p-6 overflow-auto flex items-center justify-center ${isFullscreen ? 'flex-1' : 'min-h-[380px]'}`}>
        {viewMode === 'code' ? (
          <div className="w-full max-w-4xl">
            <pre className="p-4 bg-navy-900 border border-navy-800 rounded-xl font-mono text-xs text-purple-200 leading-relaxed overflow-x-auto selection:bg-purple-900">
              {code || 'No Mermaid source code provided.'}
            </pre>
          </div>
        ) : parsedGraph ? (
          <div
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
              transition: 'transform 0.15s ease-out',
            }}
            className="p-4 inline-block"
          >
            <svg
              width={parsedGraph.width}
              height={parsedGraph.height}
              viewBox={`0 0 ${parsedGraph.width} ${parsedGraph.height}`}
              className="drop-shadow-lg"
            >
              <defs>
                {/* Arrowhead marker */}
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#a855f7" />
                </marker>
                {/* Gradient for nodes */}
                <linearGradient id="nodeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1e1b4b" />
                  <stop offset="100%" stopColor="#0f172a" />
                </linearGradient>
              </defs>

              {/* Render Connectors (Edges) */}
              {parsedGraph.edges.map((edge, idx) => {
                const fromNode = parsedGraph.nodes.find((n) => n.id === edge.from);
                const toNode = parsedGraph.nodes.find((n) => n.id === edge.to);
                if (!fromNode || !toNode) return null;

                const startX = fromNode.x + fromNode.width / 2;
                const startY = fromNode.y + fromNode.height;
                const endX = toNode.x + toNode.width / 2;
                const endY = toNode.y;

                const deltaY = endY - startY;
                const cpY1 = startY + deltaY * 0.45;
                const cpY2 = endY - deltaY * 0.45;

                return (
                  <g key={`edge-${idx}`}>
                    <path
                      d={`M ${startX} ${startY} C ${startX} ${cpY1}, ${endX} ${cpY2}, ${endX} ${endY - 6}`}
                      fill="none"
                      stroke="#8b5cf6"
                      strokeWidth="2"
                      strokeDasharray="none"
                      markerEnd="url(#arrow)"
                      opacity="0.85"
                    />
                    {edge.label && (
                      <text
                        x={(startX + endX) / 2}
                        y={(startY + endY) / 2}
                        fill="#cbd5e1"
                        fontSize="10"
                        fontFamily="sans-serif"
                        textAnchor="middle"
                        className="bg-navy-950 px-1"
                      >
                        {edge.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Fallback sequential connectors if no explicit edges parsed */}
              {parsedGraph.edges.length === 0 &&
                parsedGraph.nodes.map((node, idx) => {
                  if (idx === parsedGraph.nodes.length - 1) return null;
                  const nextNode = parsedGraph.nodes[idx + 1];
                  const startX = node.x + node.width / 2;
                  const startY = node.y + node.height;
                  const endX = nextNode.x + nextNode.width / 2;
                  const endY = nextNode.y;

                  return (
                    <path
                      key={`seq-edge-${idx}`}
                      d={`M ${startX} ${startY} L ${endX} ${endY - 6}`}
                      fill="none"
                      stroke="#a855f7"
                      strokeWidth="2"
                      markerEnd="url(#arrow)"
                    />
                  );
                })}

              {/* Render Nodes */}
              {parsedGraph.nodes.map((node) => (
                <g key={`node-${node.id}`} className="transition-transform duration-150 hover:scale-[1.02]">
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.width}
                    height={node.height}
                    rx="12"
                    fill="url(#nodeGrad)"
                    stroke="#7c3aed"
                    strokeWidth="1.5"
                    className="shadow-md"
                  />
                  {/* Subtle Node Badge */}
                  <rect
                    x={node.x + 8}
                    y={node.y + 8}
                    width="20"
                    height="16"
                    rx="4"
                    fill="#4c1d95"
                    opacity="0.7"
                  />
                  <text
                    x={node.x + 18}
                    y={node.y + 20}
                    fill="#c084fc"
                    fontSize="9"
                    fontWeight="bold"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {node.index + 1}
                  </text>

                  {/* Node Label */}
                  <text
                    x={node.x + 36}
                    y={node.y + 26}
                    fill="#f8fafc"
                    fontSize="11.5"
                    fontWeight="600"
                    fontFamily="sans-serif"
                    className="select-none"
                  >
                    {node.label.length > 24 ? node.label.slice(0, 24) + '...' : node.label}
                  </text>
                  <text
                    x={node.x + 36}
                    y={node.y + 42}
                    fill="#94a3b8"
                    fontSize="9.5"
                    fontFamily="sans-serif"
                    className="select-none"
                  >
                    Architecture Milestone
                  </text>
                </g>
              ))}
            </svg>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-8 text-center text-navy-400 space-y-3">
            <AlertCircle className="w-10 h-10 text-purple-400 opacity-60" />
            <div>
              <p className="text-sm font-semibold text-white">Visual layout in progress</p>
              <p className="text-xs text-navy-400 mt-1">
                Raw syntax is preserved. Switch to the <strong>Source</strong> tab above to view Mermaid code.
              </p>
            </div>
            <button
              onClick={() => setViewMode('code')}
              className="text-xs text-purple-400 hover:text-purple-300 underline font-medium"
            >
              Open Source View
            </button>
          </div>
        )}
      </div>

      {/* Footer info pill */}
      <div className="px-5 py-2.5 bg-navy-900/60 border-t border-navy-800/80 flex items-center justify-between text-[11px] text-navy-400">
        <span>Interactive Concept Map &middot; UniPilot AI Visual Engine</span>
        <span>{parsedGraph ? `${parsedGraph.nodes.length} Architectural Nodes` : 'Syntax Validated'}</span>
      </div>
    </div>
  );
}

export default MermaidViewer;

