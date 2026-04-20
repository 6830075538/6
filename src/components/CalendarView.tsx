/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon,
  Plus,
  Clock,
  BookOpen
} from 'lucide-react';
import { Project, PlotCard, Timepoint } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface CalendarViewProps {
  project: Project;
  onUpdate: (project: Project) => void;
  onEditCard: (cardId: string) => void;
}

export default function CalendarView({ project, onUpdate, onEditCard }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [assigningDate, setAssigningDate] = useState<string | null>(null);

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const days = [];
  const totalDays = daysInMonth(year, month);
  const offset = firstDayOfMonth(year, month);

  // Padding days
  for (let i = 0; i < offset; i++) {
    days.push(null);
  }

  // Actual days
  for (let i = 1; i <= totalDays; i++) {
    days.push(i);
  }

  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  const getCardsForDate = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return project.plotCards.filter(c => {
      // Inherit date from associated timepoint (Chapter) if card doesn't have an explicit override
      const tp = project.timepoints.find(t => t.id === c.timepointId);
      return (c.date === dateStr) || (!c.date && tp?.date === dateStr);
    });
  };

  const getTimepointsForDate = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return project.timepoints.filter(t => t.date === dateStr);
  };

  const deleteCard = (id: string) => {
    onUpdate({ ...project, plotCards: project.plotCards.filter(c => c.id !== id) });
  };

  const deleteTimepoint = (id: string) => {
    onUpdate({ 
      ...project, 
      timepoints: project.timepoints.filter(t => t.id !== id),
      // Keep scenes but unassign them from this chapter context
      plotCards: project.plotCards.map(c => c.timepointId === id ? { ...c, timepointId: 'unassigned' } : c)
    });
  };

  const assignTimepointDate = (timepointId: string, dateStr: string | undefined) => {
    onUpdate({
      ...project,
      timepoints: project.timepoints.map(t => t.id === timepointId ? { ...t, date: dateStr } : t)
    });
  };

  const assignCardDate = (cardId: string, dateStr: string | undefined) => {
     onUpdate({
      ...project,
      plotCards: project.plotCards.map(c => c.id === cardId ? { ...c, date: dateStr } : c)
    });
    setAssigningDate(null);
  };

  const assignChapterDate = (tpId: string, dateStr: string | undefined) => {
    onUpdate({
      ...project,
      timepoints: project.timepoints.map(tp => tp.id === tpId ? { ...tp, date: dateStr } : tp)
    });
    setAssigningDate(null);
  };

  return (
    <div className="flex h-full bg-white rounded-3xl overflow-hidden border border-border relative">
      <div className="flex-1 flex flex-col min-w-0">
        {/* Calendar Header */}
        <div className="px-8 py-6 border-b border-border flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-accent rounded-lg text-white">
              <CalendarIcon size={18} />
            </div>
            <h3 className="text-xl font-bold tracking-tight">{monthName} {year}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={prevMonth} className="p-2 hover:bg-bg rounded-xl transition-colors">
              <ChevronLeft size={20} />
            </button>
            <button 
              onClick={() => setCurrentDate(new Date())} 
              className="px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-bg rounded-xl transition-colors"
            >
              Today
            </button>
            <button onClick={nextMonth} className="p-2 hover:bg-bg rounded-xl transition-colors">
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="flex-1 overflow-auto bg-grid custom-scrollbar">
          <div className="grid grid-cols-7 border-b border-border sticky top-0 bg-white z-10">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-text-sub opacity-40 text-center border-r border-border last:border-r-0">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 auto-rows-[minmax(120px,auto)]">
            {days.map((day, idx) => {
              const dateStr = day ? `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` : null;
              const dayTimepoints = day ? getTimepointsForDate(day) : [];
              const dayCards = day ? getCardsForDate(day) : [];

              return (
                <div 
                  key={idx} 
                  className={cn(
                    "p-4 border-r border-b border-border transition-all flex flex-col gap-2 min-h-[140px]",
                    !day && "bg-bg/30 grayscale opacity-20",
                    day && "bg-white hover:bg-accent-soft/50 group/day"
                  )}
                >
                  {day && (
                    <>
                      <div className="flex justify-between items-start mb-1">
                        <span className={cn(
                          "text-sm font-bold font-display",
                          new Date().toDateString() === new Date(year, month, day).toDateString() ? "w-8 h-8 bg-accent text-white flex items-center justify-center rounded-full" : "text-text-sub"
                        )}>
                          {day}
                        </span>
                        <button 
                          onClick={() => setAssigningDate(dateStr)}
                          className="opacity-0 group-hover/day:opacity-100 p-1 bg-accent text-white rounded-md transition-all"
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      <div className="space-y-1">
                        {dayTimepoints.map(t => (
                          <div key={t.id} className="group/tp relative px-2 py-1 bg-primary/10 border border-primary/20 rounded-md flex items-center justify-between gap-1 overflow-hidden">
                            <div className="flex items-center gap-1 min-w-0">
                               <BookOpen size={10} className="text-primary shrink-0" />
                               <span className="text-[10px] font-bold text-primary truncate">{t.title}</span>
                            </div>
                            <button 
                              onClick={(e) => { e.stopPropagation(); deleteTimepoint(t.id); }}
                              className="opacity-0 group-hover/tp:opacity-100 hover:text-red-500 transition-opacity"
                            >
                              <Plus size={8} className="rotate-45" />
                            </button>
                          </div>
                        ))}
                        {dayCards.map(c => (
                          <div key={c.id} className="group/card relative">
                            <button 
                              onClick={() => onEditCard(c.id)}
                              className="w-full text-left px-2 py-1.5 bg-white border border-border rounded-lg shadow-sm hover:border-accent transition-all flex flex-col gap-0.5"
                            >
                              <div className="flex items-center gap-1">
                                <Clock size={8} className="text-text-sub" />
                                <span className="text-[9px] font-bold truncate pr-3">{c.title || 'Untitled'}</span>
                              </div>
                              {c.summary && <p className="text-[8px] text-text-sub line-clamp-1 italic">{c.summary}</p>}
                            </button>
                            <button 
                               onClick={(e) => { e.stopPropagation(); deleteCard(c.id); }}
                               className="absolute top-1 right-1 opacity-0 group-hover/card:opacity-100 p-1 hover:bg-red-50 text-red-500 rounded-md transition-all z-10"
                            >
                              <Plus size={8} className="rotate-45" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Unassigned / Sidebar - Now relative to fix the 'fixed' overlay issue */}
      <div className="w-[300px] border-l border-border bg-accent-soft p-6 overflow-auto custom-scrollbar hidden lg:flex flex-col gap-6 shrink-0 h-full">
        <div>
          <h4 className="text-xs font-black uppercase tracking-widest text-text-sub mb-4">Unassigned beats</h4>
          <div className="space-y-3">
             {project.plotCards.filter(c => !c.date && !project.timepoints.find(t => t.id === c.timepointId)?.date).map(card => (
               <div 
                 key={card.id}
                 className="p-4 bg-white border border-border rounded-2xl shadow-sm hover:shadow-md hover:border-accent transition-all cursor-pointer group relative"
                 onDoubleClick={() => onEditCard(card.id)}
               >
                 <button 
                   onClick={(e) => { e.stopPropagation(); deleteCard(card.id); }}
                   className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 p-2 hover:bg-red-50 text-red-500 rounded-xl transition-all"
                 >
                   <Plus size={14} className="rotate-45" />
                 </button>
                 <span className="text-[8px] font-black tracking-widest text-text-sub opacity-40 uppercase mb-1 block">Scene</span>
                 <h5 className="text-sm font-bold tracking-tight mb-1 pr-6">{card.title || 'Untitled'}</h5>
                 <p className="text-[10px] text-text-sub line-clamp-2">{card.summary || 'No summary...'}</p>
               </div>
             ))}
             {project.plotCards.filter(c => !c.date && !project.timepoints.find(t => t.id === c.timepointId)?.date).length === 0 && (
               <div className="text-center py-10 opacity-30 italic text-xs">
                 All beats assigned to timeline.
               </div>
             )}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-black uppercase tracking-widest text-text-sub mb-4">Chapters</h4>
          <div className="space-y-2">
            {project.timepoints.map(tp => (
               <div 
                 key={tp.id}
                 className={cn(
                   "p-3 rounded-xl border transition-all group relative",
                   tp.date ? "bg-white border-primary/20" : "bg-bg border-border border-dashed"
                 )}
               >
                  <button 
                    onClick={(e) => { e.stopPropagation(); deleteTimepoint(tp.id); }}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-all"
                  >
                    <Plus size={12} className="rotate-45" />
                  </button>
                 <div className="flex items-center justify-between pr-8">
                   <span className="text-[10px] font-bold truncate">{tp.title}</span>
                   {tp.date && <span className="text-[8px] bg-primary text-white px-1.5 py-0.5 rounded-full shrink-0">{tp.date}</span>}
                 </div>
               </div>
            ))}
          </div>
        </div>
      </div>
      <AnimatePresence>
        {assigningDate && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm p-6"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-[2rem] border border-border shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="p-8 border-b border-border flex justify-between items-center">
                <div>
                  <h4 className="text-xl font-bold tracking-tight">Assign Beat to Date</h4>
                  <p className="text-[10px] font-bold text-text-sub uppercase tracking-wider">{assigningDate}</p>
                </div>
                <button onClick={() => setAssigningDate(null)} className="p-2 hover:bg-bg rounded-full">
                  <Plus size={20} className="rotate-45" />
                </button>
              </div>
              
              <div className="p-6 overflow-auto custom-scrollbar space-y-8">
                 <div className="space-y-3">
                   <h5 className="text-[10px] font-black uppercase tracking-widest text-text-sub opacity-40">Unassigned Scenes</h5>
                   <div className="grid gap-2">
                     {project.plotCards.filter(c => !c.date).map(card => (
                       <button 
                         key={card.id}
                         onClick={() => assignCardDate(card.id, assigningDate)}
                         className="p-4 text-left bg-accent-soft hover:bg-accent hover:text-white rounded-2xl transition-all group"
                       >
                         <div className="text-sm font-bold">{card.title || 'Untitled Beat'}</div>
                         {card.summary && <div className="text-[10px] opacity-60 line-clamp-1">{card.summary}</div>}
                       </button>
                     ))}
                     {project.plotCards.filter(c => !c.date).length === 0 && (
                       <div className="text-center py-4 text-xs text-text-sub italic">No unassigned scenes</div>
                     )}
                   </div>
                 </div>

                 <div className="space-y-3">
                   <h5 className="text-[10px] font-black uppercase tracking-widest text-text-sub opacity-40">Unassigned Chapters</h5>
                   <div className="grid gap-2">
                     {project.timepoints.filter(t => !t.date).map(tp => (
                       <button 
                         key={tp.id}
                         onClick={() => assignChapterDate(tp.id, assigningDate)}
                         className="p-4 text-left bg-primary/5 hover:bg-primary hover:text-white rounded-2xl transition-all"
                       >
                         <div className="text-sm font-bold">{tp.title}</div>
                       </button>
                     ))}
                     {project.timepoints.filter(t => !t.date).length === 0 && (
                       <div className="text-center py-4 text-xs text-text-sub italic">No unassigned chapters</div>
                     )}
                   </div>
                 </div>
              </div>

              <div className="p-8 bg-bg border-t border-border mt-auto">
                 <button 
                   onClick={() => setAssigningDate(null)}
                   className="w-full py-4 bg-white border border-border rounded-xl text-[10px] font-black uppercase tracking-widest hover:border-accent transition-all shadow-sm"
                 >
                   Cancel
                 </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
