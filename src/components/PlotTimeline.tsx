/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  X,
  Layout,
  GripVertical,
  ChevronRight, 
  MoreHorizontal,
  PlusCircle,
  Hash,
  Users,
  UserPlus,
  GripHorizontal,
  Calendar as CalendarIcon,
  Activity,
  Clock,
  ArrowUpDown,
  Maximize2,
  Minimize2,
  Type,
  Bold,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Baseline,
  Save,
  Check,
  RefreshCw
} from 'lucide-react';
import { Project, PlotCard, ProjectStatus, PlotLine, Timepoint, Character } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import CalendarView from './CalendarView';
import { 
  DndContext, 
  DragOverlay, 
  useDraggable, 
  useDroppable,
  DragEndEvent,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  TouchSensor,
  closestCorners
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface PlotTimelineProps {
  project: Project;
  onUpdate: (project: Project) => void;
}

export default function PlotTimeline({ project, onUpdate }: PlotTimelineProps) {
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [activeDragCardId, setActiveDragCardId] = useState<string | null>(null);
  const [activeDragLineId, setActiveDragLineId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'architecture' | 'calendar'>('architecture');
  const [sortMode, setSortMode] = useState<'index' | 'date'>('index');
  const [isZenMode, setIsZenMode] = useState(false);
  const editorRef = React.useRef<HTMLDivElement>(null);
  
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [lastSaved, setLastSaved] = useState<string | null>(null);

  const editingCard = project.plotCards.find(c => c.id === editingCardId);

  // Focus Mode Content Sync
  React.useEffect(() => {
    if (isZenMode && editorRef.current && editingCard) {
      if (editorRef.current.innerHTML !== (editingCard.summary || '')) {
        editorRef.current.innerHTML = editingCard.summary || '';
      }
    }
  }, [isZenMode, editingCard?.id]);

  React.useEffect(() => {
    if (!isZenMode) return;
    const interval = setInterval(() => {
      setSaveStatus('saving');
      // Simulate backend persistence heartbeat
      setTimeout(() => {
        setSaveStatus('saved');
        setLastSaved(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }, 1500);
    }, 30000);
    return () => clearInterval(interval);
  }, [isZenMode]);

  const execStyle = (command: string, value: string = '') => {
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand(command, false, value);
    if (editorRef.current && editingCard) {
      updateCard(editingCard.id, { summary: editorRef.current.innerHTML });
    }
  };
  const sortedTimepoints: Timepoint[] = useMemo(() => {
    if (sortMode === 'index') return project.timepoints;
    return [...project.timepoints].sort((a, b) => {
      if (!a.date) return 1;
      if (!b.date) return -1;
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });
  }, [project.timepoints, sortMode]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    })
  );

  React.useEffect(() => {
    if ((!project.plotLines || project.plotLines.length === 0) || 
        (!project.timepoints || project.timepoints.length === 0)) {
      onUpdate({
        ...project,
        plotLines: project.plotLines?.length ? project.plotLines : [{ id: 'main', title: 'Main Plot', color: '#6366F1' }],
        timepoints: project.timepoints?.length ? project.timepoints : [
          { id: 't1', title: 'Chapter 1' },
          { id: 't2', title: 'Chapter 2' },
          { id: 't3', title: 'Chapter 3' },
        ],
      });
    }
  }, [project.id]);

  const handleDragStart = (event: DragStartEvent) => {
    if (project.plotLines.some(pl => pl.id === event.active.id)) {
      setActiveDragLineId(event.active.id as string);
    } else {
      setActiveDragCardId(event.active.id as string);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragCardId(null);
    setActiveDragLineId(null);

    if (!over) return;

    // Handle Line Reordering
    if (project.plotLines.some(pl => pl.id === active.id)) {
      if (active.id !== over.id) {
        const oldIndex = project.plotLines.findIndex(pl => pl.id === active.id);
        const newIndex = project.plotLines.findIndex(pl => pl.id === over.id);
        
        if (oldIndex !== -1 && newIndex !== -1) {
          onUpdate({
            ...project,
            plotLines: arrayMove(project.plotLines, oldIndex, newIndex)
          });
        }
      }
      return;
    }

    // Handle Card Moving
    if (active.id !== over.id) {
      // Ensure over.id is a cell coordinate (lineId:timepointId)
      if (typeof over.id === 'string' && over.id.includes(':')) {
        const [lineId, timepointId] = over.id.split(':');
        const cardId = active.id as string;
        
        onUpdate({ 
          ...project, 
          plotCards: project.plotCards.map(c => 
            c.id === cardId ? { ...c, plotLineId: lineId, timepointId } : c
          ) 
        });
      }
    }
  };

  const addTimepoint = () => {
    const nextChapter = (project.timepoints?.length || 0) + 1;
    const newTimepoint: Timepoint = {
      id: crypto.randomUUID(),
      title: `Chapter ${nextChapter}`
    };
    onUpdate({
      ...project,
      timepoints: [...(project.timepoints || []), newTimepoint]
    });
  };

  const addPlotLine = () => {
    const newPlotLine: PlotLine = {
      id: crypto.randomUUID(),
      title: `Subplot ${String.fromCharCode(65 + (project.plotLines?.length || 0) - 1)}`,
      color: '#CBD5E1'
    };
    onUpdate({
      ...project,
      plotLines: [...(project.plotLines || []), newPlotLine]
    });
  };

  const addCard = (plotLineId: string, timepointId: string) => {
    const newCard: PlotCard = {
      id: crypto.randomUUID(),
      title: 'New Scene',
      summary: '',
      status: 'Draft',
      plotLineId,
      timepointId
    };
    onUpdate({ ...project, plotCards: [...project.plotCards, newCard] });
    setEditingCardId(newCard.id);
  };

  const updateCard = (id: string, updates: Partial<PlotCard>) => {
    onUpdate({
      ...project,
      plotCards: project.plotCards.map(c => c.id === id ? { ...c, ...updates } : c)
    });
  };

  const deleteCard = (id: string) => {
    onUpdate({ ...project, plotCards: project.plotCards.filter(c => c.id !== id) });
    setEditingCardId(null);
  };

  const updatePlotLine = (id: string, updates: Partial<PlotLine>) => {
    onUpdate({
      ...project,
      plotLines: project.plotLines.map(pl => pl.id === id ? { ...pl, ...updates } : pl)
    });
  };

  const updateTimepoint = (id: string, updates: Partial<Timepoint>) => {
    onUpdate({
      ...project,
      timepoints: project.timepoints.map(t => t.id === id ? { ...t, ...updates } : t)
    });
  };

  const deletePlotLine = (id: string) => {
    onUpdate({
      ...project,
      plotLines: project.plotLines.filter(pl => pl.id !== id),
      plotCards: project.plotCards.filter(c => c.plotLineId !== id)
    });
  };

  const deleteTimepoint = (id: string) => {
    onUpdate({
      ...project,
      timepoints: project.timepoints.filter(t => t.id !== id),
      plotCards: project.plotCards.filter(c => c.timepointId !== id)
    });
  };

  const activeDragCard = project.plotCards.find(c => c.id === activeDragCardId);

  return (
    <DndContext 
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart} 
      onDragEnd={handleDragEnd}
    >
      <div className="h-full flex flex-col bg-[#F8FAFC]">
        {/* HUD Header */}
        <div className="h-16 border-b border-border bg-white/40 backdrop-blur-xl px-10 flex items-center justify-between shrink-0 z-40 sticky top-0">
          <div className="flex items-center gap-6">
             <div className="w-10 h-10 bg-accent-soft rounded-2xl flex items-center justify-center text-accent ring-1 ring-accent/10">
               <Layout size={18} />
             </div>
             <div>
               <h3 className="text-sm font-bold tracking-tight text-text-main">Plot Architecture</h3>
               <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-text-sub opacity-50">Narrative structural planning</p>
             </div>
          </div>

          <div className="flex items-center gap-8">
            <div className="flex p-0.5 bg-accent-soft rounded-2xl border border-border shadow-inner">
              <button 
                onClick={() => setViewMode('architecture')}
                className={cn(
                  "px-5 py-2 text-[10px] font-black uppercase tracking-widest rounded-[0.85rem] transition-all flex items-center gap-2",
                  viewMode === 'architecture' ? "bg-white shadow-high text-accent" : "text-text-sub hover:text-accent"
                )}
              >
                <Layout size={12} /> Grid
              </button>
              <button 
                onClick={() => setViewMode('calendar')}
                className={cn(
                  "px-5 py-2 text-[10px] font-black uppercase tracking-widest rounded-[0.85rem] transition-all flex items-center gap-2",
                  viewMode === 'calendar' ? "bg-white shadow-high text-accent" : "text-text-sub hover:text-accent"
                )}
              >
                <CalendarIcon size={12} /> Sync
              </button>
            </div>

            <div className="flex p-0.5 bg-accent-soft rounded-2xl border border-border shadow-inner">
              <button 
                onClick={() => setSortMode('index')}
                className={cn(
                  "px-5 py-2 text-[10px] font-black uppercase tracking-widest rounded-[0.85rem] transition-all flex items-center gap-2",
                  sortMode === 'index' ? "bg-white shadow-high text-accent" : "text-text-sub hover:text-accent"
                )}
              >
                <Hash size={12} /> Narrative
              </button>
              <button 
                onClick={() => setSortMode('date')}
                className={cn(
                  "px-5 py-2 text-[10px] font-black uppercase tracking-widest rounded-[0.85rem] transition-all flex items-center gap-2",
                  sortMode === 'date' ? "bg-white shadow-high text-accent" : "text-text-sub hover:text-accent"
                )}
              >
                <Clock size={12} /> Chrono
              </button>
            </div>

            <div className="h-6 w-[1px] bg-border mx-1" />

            <div className="flex items-center gap-4">
              <button 
                onClick={addPlotLine}
                className="flex items-center gap-2 px-5 py-2 bg-white border border-border rounded-2xl text-[10px] font-black uppercase tracking-widest hover:border-accent hover:text-accent hover:shadow-soft transition-all"
              >
                <Plus size={12} /> Add Line
              </button>
              <button 
                onClick={addTimepoint}
                className="flex items-center gap-2 px-6 py-2.5 bg-accent text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:shadow-xl hover:shadow-accent/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <PlusCircle size={14} /> New Beat
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-grid relative p-8">
          {viewMode === 'calendar' ? (
            <CalendarView 
              project={project} 
              onUpdate={onUpdate} 
              onEditCard={(id) => setEditingCardId(id)} 
            />
          ) : (
            <div className="inline-block min-w-full">
              {/* Narrative Chronicle Axis */}
              <div className="flex mb-10 h-24">
                <div className="w-64 shrink-0 px-6 flex flex-col justify-end pb-4">
                   <div className="flex items-center gap-2 mb-2">
                     <CalendarIcon size={12} className="text-accent opacity-40" />
                     <span className="text-[8px] font-black uppercase tracking-[0.2em] text-text-sub opacity-30">Chronicle Axis</span>
                   </div>
                </div>
                <div className="flex-1 relative">
                   {/* The primary axis line */}
                   <div className="absolute bottom-6 left-0 right-0 h-1 bg-gradient-to-r from-accent/5 via-accent/40 to-accent/5 rounded-full" />
                   
                   {/* Date Bubbles and Markers */}
                   <div className="flex">
                    {sortedTimepoints.map((timepoint, idx) => {
                      const dateObj = timepoint.date ? new Date(timepoint.date) : null;
                      const formattedDate = dateObj && !isNaN(dateObj.getTime()) 
                        ? dateObj.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                        : null;

                      return (
                        <div key={timepoint.id} className="w-80 shrink-0 flex flex-col items-center justify-end h-24 relative">
                          <AnimatePresence>
                            {formattedDate && (
                              <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="absolute top-0 px-3 py-1 bg-white border border-accent/20 rounded-full shadow-sm"
                              >
                                <span className="text-[9px] font-black text-accent uppercase tracking-widest">{formattedDate}</span>
                              </motion.div>
                            )}
                          </AnimatePresence>
                          
                          {/* Anchor Needle */}
                          <div className={cn(
                            "w-[2px] h-8 bg-gradient-to-t from-accent to-transparent brightness-125 mb-0.5 transition-all duration-500",
                            timepoint.date ? "opacity-100" : "opacity-20"
                          )} />
                          
                          {/* Pulsing Core */}
                          <div className="relative mb-4">
                            <div className={cn(
                              "w-3 h-3 rounded-full bg-accent border-2 border-white shadow-lg transition-all z-10 relative",
                              !timepoint.date && "bg-border grayscale"
                            )} />
                            {timepoint.date && (
                              <div className="absolute inset-0 w-3 h-3 rounded-full bg-accent animate-ping opacity-20" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                   </div>
                </div>
              </div>

              {/* Header Row: Timepoints */}
              <div className="flex mb-4">
                <div className="w-64 shrink-0 flex items-center px-6">
                   <span className="text-[10px] font-black uppercase tracking-[0.3em] text-text-sub opacity-30">Plot Rows</span>
                </div>
                {sortedTimepoints.map((timepoint) => {
                  const originalIdx = project.timepoints.findIndex(t => t.id === timepoint.id);
                  return (
                    <div key={timepoint.id} className="w-80 shrink-0 px-4 group/tp">
                      <div className="bg-white border border-border rounded-2xl p-4 shadow-sm group-hover/tp:border-accent transition-all relative">
                        <div className="flex items-center justify-between mb-1 text-primary">
                          <div className="flex items-center gap-2">
                            <span className="text-[8px] font-black tracking-widest opacity-40 uppercase">Chapter {originalIdx + 1}</span>
                            <input 
                              type="date"
                              value={timepoint.date || ''}
                              onChange={(e) => updateTimepoint(timepoint.id, { date: e.target.value })}
                              className="bg-transparent text-[9px] font-bold focus:outline-none border-none cursor-pointer p-0"
                            />
                          </div>
                          <button 
                            onClick={() => deleteTimepoint(timepoint.id)}
                            className="opacity-0 group-hover/tp:opacity-100 p-1 hover:bg-red-50 text-red-500 rounded-lg transition-all"
                          >
                            <X size={12} />
                          </button>
                        </div>
                        <input 
                          type="text" 
                          value={timepoint.title}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => updateTimepoint(timepoint.id, { title: e.target.value })}
                          className={cn(
                            "w-full bg-transparent text-sm font-bold tracking-tight outline-none focus:text-accent",
                            timepoint.title.startsWith('Chapter ') && "text-text-sub/40 focus:text-accent"
                          )}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

            {/* Grid Rows: Plot Lines */}
            <div className="space-y-4">
              <SortableContext items={project.plotLines.map(pl => pl.id)} strategy={verticalListSortingStrategy}>
                {project.plotLines.map((line) => (
                  <PlotLineRow 
                    key={line.id} 
                    line={line} 
                    project={project} 
                    sortedTimepoints={sortedTimepoints}
                    updatePlotLine={updatePlotLine}
                    deletePlotLine={deletePlotLine}
                    addCard={addCard}
                    editingCardId={editingCardId}
                    activeDragCardId={activeDragCardId}
                    setEditingCardId={setEditingCardId}
                  />
                ))}
              </SortableContext>
            </div>
          </div>
        )}
      </div>

        {/* Drag Overlay */}
        <DragOverlay adjustScale={true}>
          {activeDragLineId && project.plotLines.find(pl => pl.id === activeDragLineId) && (
            <div className="flex w-full bg-white/80 backdrop-blur-md border-2 border-accent border-dashed rounded-3xl overflow-hidden shadow-2xl scale-[1.02] opacity-90">
               <div className="w-64 shrink-0 px-6 py-6 border-r border-border flex flex-col justify-center relative">
                 <div className="absolute left-0 top-0 bottom-0 w-1 rounded-full" style={{ backgroundColor: project.plotLines.find(pl => pl.id === activeDragLineId)?.color }} />
                 <h3 className="text-lg font-bold italic text-accent">{project.plotLines.find(pl => pl.id === activeDragLineId)?.title}</h3>
                 <span className="text-[10px] font-black uppercase tracking-widest text-text-sub opacity-50 mt-1">Reordering Lane...</span>
               </div>
               <div className="flex-1 flex gap-4 p-4 overflow-hidden">
                 {[1, 2, 3].map(i => (
                   <div key={i} className="w-80 shrink-0 h-44 bg-accent-soft/30 rounded-[2rem] border-2 border-dashed border-accent/20" />
                 ))}
               </div>
            </div>
          )}
          
          {activeDragCardId && activeDragCard ? (
            <div className={cn(
              "w-72 h-44 bg-white border-2 border-accent rounded-[2rem] p-6 shadow-2xl flex flex-col scale-105 opacity-90 rotate-2",
            )}>
              <div className="flex items-center justify-between mb-4">
                <div className={cn(
                  "px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest bg-accent text-white"
                )}>
                  {activeDragCard.status}
                </div>
                {project.characters.filter(c => (activeDragCard.involvedCharacterIds || []).includes(c.id)).length > 0 && (
                  <div className="flex items-center -space-x-2">
                    {project.characters.filter(c => (activeDragCard.involvedCharacterIds || []).includes(c.id)).slice(0, 3).map(char => (
                      <div key={char.id} className="w-5 h-5 rounded-full border border-white bg-bg overflow-hidden shadow-sm">
                        {char.image ? (
                           <img src={char.image} alt={char.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                           <div className="w-full h-full flex items-center justify-center bg-accent-soft text-accent">
                             <Users size={8} />
                           </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <h4 className="text-lg font-bold tracking-tight mb-2 line-clamp-2 leading-tight">
                {activeDragCard.title || 'New Scene'}
              </h4>
              <p className="text-[11px] text-text-sub line-clamp-2 italic opacity-60 leading-relaxed">
                {activeDragCard.summary || 'Summary...'}
              </p>
            </div>
          ) : null}
        </DragOverlay>

        {/* Editing Side Panel */}
        <AnimatePresence>
          {editingCard && (
            <motion.div 
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              className="fixed inset-y-0 right-0 w-full md:w-[480px] bg-white border-l border-border shadow-2xl z-[100] p-10 flex flex-col"
            >
              <div className="flex justify-between items-center mb-12">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] text-accent mb-2 block">Card Details</span>
                  <h3 className="text-2xl font-bold tracking-tight">Edit Narrative Beat</h3>
                </div>
                <button 
                  onClick={() => setEditingCardId(null)}
                  className="p-3 hover:bg-bg rounded-2xl text-text-sub transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-auto space-y-10 pr-2 custom-scrollbar">
                <div className="space-y-4">
                  <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-text-sub opacity-40">Scene Title</label>
                  <input 
                    type="text" 
                    value={editingCard.title}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => updateCard(editingCard.id, { title: e.target.value })}
                    className={cn(
                      "w-full px-6 py-4 bg-accent-soft border border-border rounded-2xl focus:outline-none focus:border-accent transition-all text-xl font-bold font-display",
                      editingCard.title === 'New Scene' && "text-text-sub/40 focus:text-text-main"
                    )}
                    placeholder="The Gathering Storm..."
                  />
                </div>

                <div className="space-y-4">
                  <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-text-sub opacity-40">Lane Status</label>
                  <select 
                    value={editingCard.status}
                    onChange={(e) => updateCard(editingCard.id, { status: e.target.value as ProjectStatus })}
                    className="w-full px-5 py-4 bg-accent-soft border border-border rounded-2xl text-[10px] font-black uppercase tracking-widest outline-none focus:border-accent transition-all"
                  >
                    <option value="Draft">Draft Mode</option>
                    <option value="Final">Final Cut</option>
                  </select>
                </div>

                <div className="space-y-4">
                  <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-text-sub opacity-40">Cast in Scene</label>
                  <div className="flex flex-wrap gap-2">
                    {project.characters.map(char => {
                      const isInvolved = (editingCard.involvedCharacterIds || []).includes(char.id);
                      return (
                        <button
                          key={char.id}
                          onClick={() => {
                            const currentIds = editingCard.involvedCharacterIds || [];
                            const nextIds = isInvolved 
                              ? currentIds.filter(id => id !== char.id)
                              : [...currentIds, char.id];
                            updateCard(editingCard.id, { involvedCharacterIds: nextIds });
                          }}
                          className={cn(
                            "flex items-center gap-2 px-3 py-2 rounded-xl border transition-all",
                            isInvolved 
                              ? "bg-accent text-white border-accent shadow-md shadow-accent/20" 
                              : "bg-accent-soft border-border text-text-sub hover:border-accent/40"
                          )}
                        >
                          <div className="w-5 h-5 rounded-md overflow-hidden bg-bg border border-white/20 shrink-0">
                            {char.image ? (
                              <img src={char.image} alt={char.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-accent/10">
                                <Users size={10} className="text-accent" />
                              </div>
                            )}
                          </div>
                          <span className="text-[10px] font-bold truncate max-w-[80px]">{char.name}</span>
                          {isInvolved && <Check size={10} />}
                        </button>
                      );
                    })}
                    {project.characters.length === 0 && (
                      <div className="text-[10px] font-bold text-text-sub opacity-40 p-4 border border-dashed border-border rounded-xl w-full text-center">
                        No characters currently in cast. Go to Cast tab to recruit actors.
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-text-sub opacity-40">Narrative Synthesis</label>
                    <button 
                      onClick={() => setIsZenMode(true)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-accent-soft border border-border rounded-lg text-[9px] font-black uppercase tracking-widest hover:border-accent transition-all group"
                    >
                      <Maximize2 size={10} className="group-hover:scale-110 transition-transform" />
                      Focus Mode
                    </button>
                  </div>
                  <textarea 
                    value={editingCard.summary}
                    onChange={(e) => updateCard(editingCard.id, { summary: e.target.value })}
                    className="w-full px-6 py-6 bg-accent-soft border border-border rounded-3xl text-lg font-serif italic text-text-main outline-none focus:border-accent min-h-[300px] resize-none leading-relaxed"
                    placeholder="Synthesize the events of this beat..."
                  />
                </div>
              </div>

              <div className="pt-10 border-t border-border mt-10 flex gap-4">
                <button 
                  onClick={() => setEditingCardId(null)}
                  className="flex-1 py-4 bg-bg text-text-sub text-[10px] font-black uppercase tracking-[0.2em] rounded-2xl hover:bg-border transition-all"
                >
                  Save
                </button>
                <button 
                  onClick={() => deleteCard(editingCard.id)}
                  className="p-4 border border-red-100 text-red-500 rounded-2xl hover:bg-red-50 transition-all"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Focus Mode Overlay */}
        <AnimatePresence>
          {isZenMode && editingCard && (
            <motion.div 
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-0 z-[300] bg-bg flex flex-col items-center justify-center p-6 md:p-20 overflow-hidden"
            >
              <div className="absolute top-12 left-12 flex items-center gap-4">
                <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center text-white rotate-3">
                  <Type size={20} />
                </div>
                <div className="hidden sm:block">
                  <h3 className="text-sm font-bold tracking-tight">{editingCard.title}</h3>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-text-sub opacity-40 italic">Beat Synthesis Active</p>
                </div>
              </div>

              <button 
                onClick={() => setIsZenMode(false)}
                className="absolute top-12 right-12 p-3 hover:bg-accent-soft rounded-2xl text-text-sub hover:text-accent transition-all flex items-center gap-2 group"
              >
                <span className="text-[10px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">Exit Focus</span>
                <Minimize2 size={24} />
              </button>

              <div className="w-full max-w-4xl h-full flex flex-col gap-8 mt-16 md:mt-0">
                {/* Artistic Rich Text Toolbar */}
                <div className="flex flex-wrap items-center gap-2 p-2 bg-white border border-border rounded-2xl shadow-xl shadow-accent/5 z-50">
                  <div className="flex items-center gap-1 border-r border-border pr-2 mr-1">
                    <select 
                      onChange={(e) => execStyle('fontName', e.target.value)}
                      className="bg-accent-soft border-none rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-widest outline-none cursor-pointer hover:bg-accent/10 transition-colors"
                    >
                      <option value="Inter">Sans (UI)</option>
                      <option value="serif">Serif (Classic)</option>
                      <option value="monospace">Mono (Code)</option>
                      <option value="'Playfair Display', serif">Display (Bold)</option>
                      <option value="'JetBrains Mono', monospace">Technical</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1 border-r border-border pr-2 mr-1">
                    <select 
                      onChange={(e) => execStyle('fontSize', e.target.value)}
                      className="bg-accent-soft border-none rounded-lg px-3 py-1.5 text-[10px] font-black outline-none cursor-pointer hover:bg-accent/10 transition-colors"
                    >
                      <option value="1">Small</option>
                      <option value="3">Normal</option>
                      <option value="5">Large</option>
                      <option value="7">Huge</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1 border-r border-border pr-2 mr-1">
                    <button 
                      onClick={() => execStyle('bold')}
                      className="p-2 rounded-lg transition-all hover:bg-accent-soft text-text-sub"
                    >
                      <Bold size={14} />
                    </button>
                    <button 
                      onClick={() => execStyle('underline')}
                      className="p-2 rounded-lg transition-all hover:bg-accent-soft text-text-sub"
                    >
                      <Underline size={14} />
                    </button>
                  </div>

                  <div className="flex items-center gap-1 border-r border-border pr-2 mr-1">
                    <button 
                      onClick={() => execStyle('justifyLeft')}
                      className="p-2 rounded-lg transition-all hover:bg-accent-soft text-text-sub"
                    >
                      <AlignLeft size={14} />
                    </button>
                    <button 
                      onClick={() => execStyle('justifyCenter')}
                      className="p-2 rounded-lg transition-all hover:bg-accent-soft text-text-sub"
                    >
                      <AlignCenter size={14} />
                    </button>
                    <button 
                      onClick={() => execStyle('justifyRight')}
                      className="p-2 rounded-lg transition-all hover:bg-accent-soft text-text-sub"
                    >
                      <AlignRight size={14} />
                    </button>
                    <button 
                      onClick={() => execStyle('justifyFull')}
                      className="p-2 rounded-lg transition-all hover:bg-accent-soft text-text-sub"
                    >
                      <AlignJustify size={14} />
                    </button>
                  </div>
                  
                  <div className="ml-auto px-4 flex items-center gap-2">
                    <Baseline size={12} className="text-accent" />
                    <span className="text-[9px] font-black uppercase tracking-widest text-text-sub">Artistic Freedom Active</span>
                  </div>
                </div>

                <div className="flex-1 relative overflow-auto custom-scrollbar">
                  <div 
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={(e) => {
                      if (editingCard) {
                        updateCard(editingCard.id, { summary: e.currentTarget.innerHTML });
                      }
                    }}
                    className="w-full min-h-full bg-transparent leading-[1.8] text-text-main outline-none px-4 selection:bg-accent/10 transition-all font-serif"
                  />
                  
                  {/* Decorative Elements */}
                  <div className="absolute top-0 left-0 w-px h-full bg-border/20 -translate-x-8" />
                  <div className="absolute top-0 right-0 w-px h-full bg-border/20 translate-x-8" />
                </div>

                <div className="flex items-center justify-between pt-8 border-t border-border/50 text-text-sub">
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Word Count</span>
                      <span className="text-sm font-bold">
                        {(editingCard.summary || '').replace(/<[^>]*>/g, ' ').trim().split(/\s+/).filter(Boolean).length}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 pr-6 border-r border-border/50">
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Characters</span>
                      <span className="text-sm font-bold">
                        {(editingCard.summary || '').replace(/<[^>]*>/g, '').length}
                      </span>
                    </div>
                    
                    {/* Auto-Save Indicator */}
                    <div className="flex items-center gap-2 transition-all duration-500">
                      <div className="relative">
                        {saveStatus === 'saving' ? (
                          <RefreshCw size={12} className="text-accent animate-spin" />
                        ) : (
                          <Check size={12} className={cn("transition-all", saveStatus === 'saved' ? "text-green-500 scale-110" : "text-text-sub opacity-30")} />
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-40">
                          {saveStatus === 'saving' ? 'Synchronizing...' : 'Cloud Protocol'}
                        </span>
                        {lastSaved && (
                          <span className="text-[8px] font-bold text-text-sub/60">Last saved {lastSaved}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-[0.2em] opacity-30 animate-pulse">
                    Crafting Narrative with Plotweave
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DndContext>
  );
}

function DroppableCell({ id, hasCard, onAdd, children }: { id: string, hasCard: boolean, onAdd: () => void, children: React.ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({
    id: id,
    disabled: hasCard // Cannot drop if already has card (or simple swap later)
  });

  return (
    <div 
      ref={setNodeRef}
      className={cn(
        "w-full h-44 transition-all duration-200 rounded-[2rem]",
        isOver && !hasCard && "bg-accent/5 ring-4 ring-accent/10 border-2 border-dashed border-accent"
      )}
    >
      {hasCard ? (
        children
      ) : (
        <button 
          onClick={onAdd}
          className="w-full h-44 border-2 border-dashed border-border rounded-[2rem] hover:border-accent hover:bg-accent/5 transition-all flex flex-col items-center justify-center gap-3 group/add"
        >
          <div className="w-10 h-10 rounded-full bg-bg flex items-center justify-center text-text-sub opacity-20 group-hover/add:opacity-100 group-hover/add:bg-accent group-hover/add:text-white transition-all">
            <Plus size={20} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-text-sub opacity-20 group-hover/add:opacity-100">Add Beat</span>
        </button>
      )}
    </div>
  );
}

function DraggableCard({ card, lineColor, isActive, isDragging, onEdit, characters }: { card: PlotCard, lineColor: string, isActive: boolean, isDragging: boolean, onEdit: () => void, characters: Character[] }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: card.id,
  });

  const involvedChars = characters.filter(c => (card.involvedCharacterIds || []).includes(c.id));

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    opacity: isDragging ? 0 : 1, // Hide original card while dragging
  } : undefined;

  return (
    <div 
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onEdit}
      className={cn(
        "w-full h-44 bg-white border border-border rounded-[2rem] p-6 cursor-grab active:cursor-grabbing shadow-sm hover:shadow-xl hover:border-accent transition-all flex flex-col group/card relative overflow-hidden",
        isActive && "ring-8 ring-accent/5 border-accent",
        isDragging && "opacity-0"
      )}
    >
      <div className="absolute top-0 right-0 p-4 opacity-0 group-hover/card:opacity-100 transition-all">
        <GripHorizontal size={16} className="text-text-sub" />
      </div>
      
      <div className="flex items-center justify-between mb-4">
        <div className={cn(
          "px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest",
          card.status === 'Final' ? "bg-green-100 text-green-600" : "bg-accent-soft text-accent"
        )}>
          {card.status}
        </div>
        {involvedChars.length > 0 && (
          <div className="flex items-center -space-x-2">
            {involvedChars.slice(0, 3).map(char => (
              <div 
                key={char.id} 
                className="w-5 h-5 rounded-full border border-white bg-bg overflow-hidden shadow-sm"
                title={char.name}
              >
                {char.image ? (
                  <img src={char.image} alt={char.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-accent-soft text-accent">
                    <Users size={8} />
                  </div>
                )}
              </div>
            ))}
            {involvedChars.length > 3 && (
              <div className="w-5 h-5 rounded-full border border-white bg-accent text-white flex items-center justify-center text-[7px] font-bold">
                +{involvedChars.length - 3}
              </div>
            )}
          </div>
        )}
      </div>

      <h4 className="text-lg font-bold tracking-tight mb-2 line-clamp-2 leading-tight select-none">
        {card.title || 'New Scene'}
      </h4>
      <p 
        className="text-[11px] text-text-sub line-clamp-2 italic opacity-60 leading-relaxed select-none"
        dangerouslySetInnerHTML={{ __html: (card.summary || 'Summary...').replace(/<[^>]*>/g, ' ') }}
      />
      
      <div className="mt-auto h-1 w-full rounded-full bg-bg">
        <div 
          className="h-full rounded-full transition-all duration-500" 
          style={{ width: card.status === 'Final' ? '100%' : '30%', backgroundColor: lineColor }} 
        />
      </div>
    </div>
  );
}

interface PlotLineRowProps {
  key?: string | React.Key;
  line: PlotLine;
  project: Project;
  sortedTimepoints: Timepoint[];
  updatePlotLine: (id: string, updates: Partial<PlotLine>) => void;
  deletePlotLine: (id: string) => void;
  addCard: (plotLineId: string, timepointId: string) => void;
  editingCardId: string | null;
  activeDragCardId: string | null;
  setEditingCardId: React.Dispatch<React.SetStateAction<string | null>>;
}

function PlotLineRow({ 
  line, 
  project, 
  sortedTimepoints, 
  updatePlotLine, 
  deletePlotLine, 
  addCard, 
  editingCardId, 
  activeDragCardId, 
  setEditingCardId 
}: PlotLineRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: line.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="flex group/line relative">
      {/* Lane Header */}
      <div className="w-64 shrink-0 px-6 py-6 border-r border-border/50 flex flex-col justify-center relative bg-white group-hover/line:bg-bg/10 transition-colors">
         <div className="absolute left-0 top-0 bottom-0 w-1 rounded-full" style={{ backgroundColor: line.color }} />
         
         {/* Drag Handle */}
         <div 
           {...attributes} 
           {...listeners} 
           className="absolute right-2 top-2 p-1.5 opacity-0 group-hover/line:opacity-100 cursor-grab active:cursor-grabbing text-text-sub hover:text-accent transition-all rounded-lg hover:bg-accent-soft"
         >
           <GripVertical size={14} />
         </div>

         <div className="flex items-center justify-between mb-2">
           <input 
              type="text" 
              value={line.title}
              onFocus={(e) => e.target.select()}
              onChange={(e) => updatePlotLine(line.id, { title: e.target.value })}
              className={cn(
                "bg-transparent text-lg font-bold italic tracking-tight outline-none focus:text-accent w-full",
                line.title.startsWith('Subplot ') && "text-text-sub/40 focus:text-accent"
              )}
           />
         </div>
         <div className="flex items-center gap-2">
           <input 
              type="color" 
              value={line.color}
              onChange={(e) => updatePlotLine(line.id, { color: e.target.value })}
              className="w-4 h-4 rounded-full border-none cursor-pointer bg-transparent"
           />
           <button 
            onClick={() => deletePlotLine(line.id)}
            className="opacity-0 group-hover/line:opacity-100 text-[8px] font-black uppercase tracking-widest text-red-400 hover:text-red-500 transition-all ml-auto"
           >
              Delete Lane
           </button>
         </div>
      </div>

      {/* Cells */}
      {sortedTimepoints.map((timepoint) => {
        const card = project.plotCards.find(c => c.plotLineId === line.id && c.timepointId === timepoint.id);
        return (
          <div key={timepoint.id} className="w-80 shrink-0 px-4">
            <DroppableCell 
              id={`${line.id}:${timepoint.id}`}
              hasCard={!!card}
              onAdd={() => addCard(line.id, timepoint.id)}
            >
              {card && (
                <DraggableCard 
                  card={card}
                  lineColor={line.color}
                  isActive={editingCardId === card.id}
                  isDragging={activeDragCardId === card.id}
                  onEdit={() => setEditingCardId(card.id)}
                  characters={project.characters}
                />
              )}
            </DroppableCell>
          </div>
        );
      })}
    </div>
  );
}
