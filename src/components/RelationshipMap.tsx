/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Project, Character } from '../types';
import { X, ZoomIn, ZoomOut, Maximize2, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';

interface RelationshipMapProps {
  project: Project;
  onClose: () => void;
}

interface SocialNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  image?: string;
  role: string;
  placeholderType?: string;
}

export default function RelationshipMap({ project, onClose }: RelationshipMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // 1. DATA PREPARATION
    const nodes: SocialNode[] = project.characters.map(c => ({
      id: c.id,
      name: c.name,
      image: c.image,
      role: c.role,
      placeholderType: c.placeholderType
    }));

    const rawLinks: any[] = [];
    project.characters.forEach(char => {
      char.relationships?.forEach(rel => {
        const targetExists = project.characters.some(c => c.id === rel.targetId);
        if (targetExists) {
          rawLinks.push({
             id: rel.id,
             source: char.id,
             target: rel.targetId,
             type: rel.type,
             isMutual: rel.isMutual
          });
        }
      });
    });

    const links: any[] = [];
    const usedRawIds = new Set<string>();

    rawLinks.forEach(rl => {
      if (usedRawIds.has(rl.id)) return;

      // Check for identical reciprocal mutual bond (e.g., Lover <-> Lover)
      const reciprocal = rawLinks.find(other => 
        (typeof other.source === 'string' ? other.source : other.source.id) === rl.target && 
        (typeof other.target === 'string' ? other.target : other.target.id) === rl.source && 
        other.type === rl.type && 
        other.isMutual && rl.isMutual &&
        !usedRawIds.has(other.id)
      );

      const pairKey = [rl.source, rl.target].sort().join('-');

      if (reciprocal) {
        links.push({
          source: rl.source,
          target: rl.target,
          type: rl.type,
          isMutual: true,
          isSymmetric: true,
          pairKey
        });
        usedRawIds.add(rl.id);
        usedRawIds.add(reciprocal.id);
      } else {
        links.push({
          source: rl.source,
          target: rl.target,
          type: rl.type,
          isMutual: rl.isMutual,
          isSymmetric: false,
          pairKey
        });
        usedRawIds.add(rl.id);
      }
    });

    const linkCounts: Record<string, number> = {};
    links.forEach(l => {
      linkCounts[l.pairKey] = (linkCounts[l.pairKey] || 0) + 1;
    });

    // Sort links in each pair to determine offset
    const linkIndices: Record<string, number> = {};
    links.forEach(l => {
      const idx = linkIndices[l.pairKey] || 0;
      l.pairIndex = idx;
      linkIndices[l.pairKey] = idx + 1;
    });

    const svg = d3.select(svgRef.current)
      .attr('viewBox', [0, 0, width, height])
      .attr('width', width)
      .attr('height', height);

    svg.selectAll('*').remove();

    // Markers for arrows
    const defs = svg.append('defs');
    
    const createMarker = (id: string, color: string) => {
      defs.append('marker')
        .attr('id', id)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 44) // Refined anchor for 38px radius nodes
        .attr('refY', 0)
        .attr('orient', 'auto')
        .attr('markerWidth', 7) // Sleeker size
        .attr('markerHeight', 7)
        .attr('xoverflow', 'visible')
        .append('svg:path')
        .attr('d', 'M 0,-4 L 8,0 L 0,4') // Sharper, more elegant tip
        .attr('fill', color)
        .attr('stroke', 'none');
    };

    // Base colors (dimmed/neutral)
    createMarker('arrowhead-neutral', '#cbd5e1');
    createMarker('arrowhead-kinship', '#A5B4FC');
    createMarker('arrowhead-positive', '#86EFAC');
    createMarker('arrowhead-conflict', '#FDA4AF');

    // Focused colors (saturated "pop")
    createMarker('arrowhead-kinship-focus', '#6366F1'); 
    createMarker('arrowhead-positive-focus', '#22C55E'); 
    createMarker('arrowhead-conflict-focus', '#F43F5E');
    createMarker('arrowhead-neutral-focus', '#64748b');

    const g = svg.append('g');

    // 2. ZOOM BEHAVIOR
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Initial positioning: Center the whole graph
    svg.call(zoom.transform, d3.zoomIdentity.translate(width / 2, height / 2).scale(0.8));

    // 3. FORCE SIMULATION
    const simulation = d3.forceSimulation<SocialNode>(nodes)
      .force('link', d3.forceLink<SocialNode, any>(links).id(d => d.id).distance(220))
      .force('charge', d3.forceManyBody().strength(-2000))
      .force('center', d3.forceCenter(0, 0))
      .force('collision', d3.forceCollide().radius(80));

    // Identify connected nodes if focused
    const connectedNodeIds = new Set<string>();
    const connectedLinkIds = new Set<string>();
    
    if (focusedNodeId) {
      connectedNodeIds.add(focusedNodeId);
      links.forEach((l) => {
        const sourceId = typeof l.source === 'string' ? l.source : l.source.id;
        const targetId = typeof l.target === 'string' ? l.target : l.target.id;
        
        if (sourceId === focusedNodeId || targetId === focusedNodeId) {
          connectedNodeIds.add(sourceId);
          connectedNodeIds.add(targetId);
        }
      });
    }

    // 4. LINKS RENDERING
    const linkGroup = g.append('g')
      .selectAll('g')
      .data(links)
      .join('g')
      .attr('class', 'link-group')
      .transition()
      .duration(500)
      .attr('opacity', (l) => {
        if (!focusedNodeId) return 0.6;
        const sourceId = typeof l.source === 'string' ? l.source : l.source.id;
        const targetId = typeof l.target === 'string' ? l.target : l.target.id;
        return (sourceId === focusedNodeId || targetId === focusedNodeId) ? 1 : 0.05;
      });

    const linkLines = g.selectAll('.link-group').append('path')
      .attr('fill', 'none')
      .attr('stroke', (l: any) => {
        const sourceId = typeof l.source === 'string' ? l.source : l.source.id;
        const targetId = typeof l.target === 'string' ? l.target : l.target.id;
        
        const isConnected = focusedNodeId && (sourceId === focusedNodeId || targetId === focusedNodeId);

        // If dimmed during focus
        if (focusedNodeId && !isConnected) {
          return '#E2E8F0';
        }

        const type = l.type;
        const isKinship = ['Mother', 'Father', 'Parent', 'Sibling', 'Son', 'Daughter', 'Child'].includes(type);
        const isPositive = ['Lover', 'Ally', 'Friend'].includes(type);
        const isConflict = ['Enemy', 'Rival'].includes(type);

        if (isConnected) {
          // Vibrant "pop" version of semantic colors
          if (isKinship) return '#6366F1'; 
          if (isPositive) return '#22C55E'; 
          if (isConflict) return '#F43F5E';
          return '#64748b';
        }

        // Base semantic colors
        if (isKinship) return '#A5B4FC';
        if (isPositive) return '#86EFAC';
        if (isConflict) return '#FDA4AF';
        return '#cbd5e1';
      })
      .attr('stroke-width', (l: any) => {
        const sourceId = typeof l.source === 'string' ? l.source : l.source.id;
        const targetId = typeof l.target === 'string' ? l.target : l.target.id;
        return (focusedNodeId && (sourceId === focusedNodeId || targetId === focusedNodeId)) ? 5 : 2;
      })
      .attr('marker-end', (l: any) => {
        const sourceId = typeof l.source === 'string' ? l.source : l.source.id;
        const targetId = typeof l.target === 'string' ? l.target : l.target.id;
        const isDimmed = focusedNodeId && sourceId !== focusedNodeId && targetId !== focusedNodeId;
        if (isDimmed) return null;
        if (l.isSymmetric) return null;

        const type = l.type;
        const isKinship = ['Mother', 'Father', 'Parent', 'Sibling', 'Son', 'Daughter', 'Child'].includes(type);
        const isPositive = ['Lover', 'Ally', 'Friend'].includes(type);
        const isConflict = ['Enemy', 'Rival'].includes(type);
        const isConnected = focusedNodeId && (sourceId === focusedNodeId || targetId === focusedNodeId);

        if (isConnected) {
          if (isKinship) return 'url(#arrowhead-kinship-focus)';
          if (isPositive) return 'url(#arrowhead-positive-focus)'; 
          if (isConflict) return 'url(#arrowhead-conflict-focus)';
          return 'url(#arrowhead-neutral-focus)';
        }

        if (isKinship) return 'url(#arrowhead-kinship)';
        if (isPositive) return 'url(#arrowhead-positive)'; 
        if (isConflict) return 'url(#arrowhead-conflict)';
        return 'url(#arrowhead-neutral)';
      })
      .attr('marker-start', null)
      .attr('stroke-dasharray', (l: any) => null);

    const linkLabelGroup = g.selectAll('.link-group').append('g')
      .attr('class', 'label-container')
      .attr('opacity', (l: any) => {
        if (!focusedNodeId) return 0.8;
        const sourceId = typeof l.source === 'string' ? l.source : l.source.id;
        const targetId = typeof l.target === 'string' ? l.target : l.target.id;
        return (sourceId === focusedNodeId || targetId === focusedNodeId) ? 1 : 0.05;
      });

    linkLabelGroup.append('rect')
      .attr('rx', 4)
      .attr('ry', 4)
      .attr('fill', 'white')
      .attr('stroke', (l: any) => {
        const type = l.type;
        if (['Mother', 'Father', 'Parent', 'Sibling', 'Son', 'Daughter', 'Child'].includes(type)) return '#A5B4FC'; 
        if (['Lover', 'Ally', 'Friend'].includes(type)) return '#86EFAC'; 
        if (['Enemy', 'Rival'].includes(type)) return '#FDA4AF';
        return '#cbd5e1';
      })
      .attr('stroke-width', 0.5);

    const linkLabels = linkLabelGroup.append('text')
      .attr('font-size', '8px')
      .attr('font-weight', '800')
      .attr('fill', (l: any) => {
        const type = l.type;
        if (['Mother', 'Father', 'Parent', 'Sibling', 'Son', 'Daughter', 'Child'].includes(type)) return '#6366F1'; 
        if (['Lover', 'Ally', 'Friend'].includes(type)) return '#166534'; 
        if (['Enemy', 'Rival'].includes(type)) return '#9F1239';
        return '#64748b';
      })
      .attr('text-anchor', 'middle')
      .attr('dy', '3px')
      .attr('text-transform', 'uppercase')
      .attr('pointer-events', 'none')
      .text((d: any) => d.type);

    // 5. NODES RENDERING
    const node = g.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('class', 'node-group')
      .attr('cursor', 'pointer')
      .on('click', (event, d) => {
        event.stopPropagation();
        setFocusedNodeId(prev => prev === d.id ? null : d.id);
      })
      .call(d3.drag<any, any>()
        .on('start', (event) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          event.subject.fx = event.subject.x;
          event.subject.fy = event.subject.y;
        })
        .on('drag', (event) => {
          event.subject.fx = event.x;
          event.subject.fy = event.y;
        })
        .on('end', (event) => {
          if (!event.active) simulation.alphaTarget(0);
          event.subject.fx = null;
          event.subject.fy = null;
        })
      );
    
    node.transition()
      .duration(500)
      .style('opacity', d => {
        if (!focusedNodeId) return 1;
        return connectedNodeIds.has(d.id) ? 1 : 0.15;
      });

    // Node Circle (Background)
    node.append('circle')
      .attr('r', 38)
      .attr('fill', 'white') 
      .attr('stroke', d => d.id === focusedNodeId ? '#6366F1' : '#E8E4E1')
      .attr('stroke-width', d => d.id === focusedNodeId ? 6 : 3)
      .attr('filter', 'drop-shadow(0 8px 12px rgba(0,0,0,0.04))');

    // Clipping path for avatars
    node.append('clipPath')
      .attr('id', d => `clip-profile-${d.id}`)
      .append('circle')
      .attr('r', 36);

    node.append('image')
      .attr('xlink:href', d => {
        if (d.image) return d.image;
        const nameEnc = encodeURIComponent(d.name);
        return `https://ui-avatars.com/api/?name=${nameEnc}&background=F5F2EF&color=2D2A26&bold=true`;
      })
      .attr('x', -36)
      .attr('y', -36)
      .attr('width', 72)
      .attr('height', 72)
      .attr('clip-path', d => `url(#clip-profile-${d.id})`);

    // Node Labels
    const labelGroup = node.append('g').attr('transform', 'translate(0, 55)');
    
    labelGroup.append('text')
      .attr('text-anchor', 'middle')
      .attr('font-weight', '700')
      .attr('font-size', '12px')
      .attr('fill', '#1A1817')
      .text(d => d.name);

    labelGroup.append('text')
      .attr('text-anchor', 'middle')
      .attr('font-size', '8px')
      .attr('font-weight', '700')
      .attr('fill', '#726D6A')
      .attr('dy', '12px')
      .attr('opacity', '0.5')
      .attr('text-transform', 'uppercase')
      .text(d => d.role);

    simulation.on('tick', () => {
      linkLines
        .attr('d', (d: any) => {
          const dx = d.target.x - d.source.x;
          const dy = d.target.y - d.source.y;
          const dr = Math.sqrt(dx * dx + dy * dy);
          if (dr === 0) return null;

          const isReciprocal = linkCounts[d.pairKey] > 1;
          const offset = 14;

          if (isReciprocal) {
             const s = d.source.id < d.target.id ? d.source : d.target;
             const t = d.source.id < d.target.id ? d.target : d.source;
             const cdx = t.x - s.x;
             const cdy = t.y - s.y;
             const cdr = Math.sqrt(cdx * cdx + cdy * cdy);
             const cnx = -cdy / (cdr || 1);
             const cny = cdx / (cdr || 1);

             const m = d.pairIndex === 0 ? -1 : 1;
             const x1 = d.source.x + cnx * m * offset;
             const y1 = d.source.y + cny * m * offset;
             const x2 = d.target.x + cnx * m * offset;
             const y2 = d.target.y + cny * m * offset;
             return `M${x1},${y1}L${x2},${y2}`;
          }
          return `M${d.source.x},${d.source.y}L${d.target.x},${d.target.y}`;
        });

      linkLabelGroup.attr('transform', (d: any) => {
        const dx = d.target.x - d.source.x;
        const dy = d.target.y - d.source.y;
        const dr = Math.sqrt(dx * dx + dy * dy);
        if (dr === 0) return `translate(${(d.source.x + d.target.x) / 2}, ${(d.source.y + d.target.y) / 2})`;

        const isReciprocal = linkCounts[d.pairKey] > 1;
        const offset = 14;
        const labelGap = 20;

        let x = (d.source.x + d.target.x) / 2;
        let y = (d.source.y + d.target.y) / 2;

        if (isReciprocal) {
          const s = d.source.id < d.target.id ? d.source : d.target;
          const t = d.source.id < d.target.id ? d.target : d.source;
          const cdx = t.x - s.x;
          const cdy = t.y - s.y;
          const cdr = Math.sqrt(cdx * cdx + cdy * cdy);
          const cnx = -cdy / (cdr || 1);
          const cny = cdx / (cdr || 1);

          const m = d.pairIndex === 0 ? -1 : 1;
          // Note: Label offset should account for the direction the link was pushed
          // If the link was pushed by (cnx, cny) * m * offset, we push the label further
          x = (d.source.x + d.target.x) / 2 + cnx * m * (offset + labelGap);
          y = (d.source.y + d.target.y) / 2 + cny * m * (offset + labelGap);
        } else {
          const nx = -dy / dr;
          const ny = dx / dr;
          x += nx * labelGap;
          y += ny * labelGap;
        }

        return `translate(${x},${y})`;
      });

      linkLabelGroup.select('rect')
        .attr('opacity', 1) // Restore backdrop visibility
        .attr('width', function() {
          const textNode = d3.select((this as any).parentNode).select('text').node() as SVGTextElement;
          const length = textNode?.getComputedTextLength() || 40;
          return length + 10;
        })
        .attr('height', 12)
        .attr('x', function() { return -(parseFloat(d3.select(this).attr('width')) / 2); })
        .attr('y', -6);

      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    // 7. FOCUS TRANSITION
    if (focusedNodeId) {
      const target = nodes.find(n => n.id === focusedNodeId);
      if (target) {
        svg.transition()
          .duration(750)
          .call(
            zoom.transform,
            d3.zoomIdentity
              .translate(width / 2, height / 2)
              .scale(1.2)
              .translate(-target.x, -target.y)
          );
      }
    }

    svg.on('click', () => setFocusedNodeId(null));

    return () => simulation.stop();
  }, [project.characters, focusedNodeId]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-white z-[200] flex flex-col"
    >
      <header className="h-24 border-b border-border bg-white/80 backdrop-blur-md px-10 flex justify-between items-center shrink-0 z-50">
        <div className="flex items-center gap-8">
          <div className="w-12 h-12 bg-accent rounded-2xl flex items-center justify-center text-white shadow-xl shadow-accent/20 rotate-3">
            <Maximize2 size={24} />
          </div>
          <div>
            <h3 className="text-xl font-bold tracking-tight font-display">Social Map</h3>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-sub opacity-40 mt-1">Interconnecting character narratives</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setFocusedNodeId(null)}
            className="px-4 py-2 bg-accent-soft text-text-sub text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-accent hover:text-white transition-all disabled:opacity-30 disabled:hover:bg-accent-soft disabled:hover:text-text-sub"
            disabled={!focusedNodeId}
          >
            Clear Focus
          </button>
          <button 
            onClick={onClose}
            className="p-3.5 hover:bg-accent-soft border border-border rounded-2xl text-text-sub transition-all group"
          >
            <X size={28} className="group-hover:rotate-90 transition-transform" />
          </button>
        </div>
      </header>

      <div ref={containerRef} className="flex-1 relative bg-[#FAF9F6] overflow-hidden">
        <svg ref={svgRef} className="w-full h-full cursor-grab active:cursor-grabbing focus:outline-none social-map-svg" />
        
        <div className="absolute bottom-12 left-12 p-8 bg-white border border-border rounded-[2rem] shadow-2xl space-y-6 max-w-xs">
          <div className="space-y-4">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">Map Semantics</h4>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-[#A5B4FC] shadow-sm" />
                <span className="text-[10px] font-bold text-text-sub">Kinship & Family</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-[#86EFAC] shadow-sm" />
                <span className="text-[10px] font-bold text-text-sub">Positive & Allies</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-[#FDA4AF] shadow-sm" />
                <span className="text-[10px] font-bold text-text-sub">Conflict & Rivals</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-[#cbd5e1] shadow-sm" />
                <span className="text-[10px] font-bold text-text-sub">Other / Neutral</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border">
            <p className="text-[10px] leading-relaxed text-text-sub opacity-60 mb-4">
              Select characters to isolate narrative webs. Dash lines indicate one-way bonds.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => {
                  if (svgRef.current && containerRef.current) {
                    const width = containerRef.current.clientWidth;
                    const height = containerRef.current.clientHeight;
                    d3.select(svgRef.current).transition().duration(750).call(
                      d3.zoom<SVGSVGElement, unknown>().transform as any, 
                      d3.zoomIdentity.translate(width / 2, height / 2).scale(0.8)
                    );
                  }
                }}
                className="p-2.5 bg-accent-soft hover:bg-accent hover:text-white rounded-xl text-text-sub transition-all"
                title="Reset View"
              >
                <RefreshCw size={18} />
              </button>
              <button className="p-2.5 bg-accent-soft hover:bg-accent hover:text-white rounded-xl text-text-sub transition-all"><ZoomIn size={18} /></button>
              <button className="p-2.5 bg-accent-soft hover:bg-accent hover:text-white rounded-xl text-text-sub transition-all"><ZoomOut size={18} /></button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
