/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Globe, 
  Trash2, 
  ChevronRight, 
  ChevronDown,
  X,
  Tag,
  AtSign,
  ArrowLeft
} from 'lucide-react';
import { Project, WorldEntity, TemplateBlock } from '../types';
import { WORLD_CATEGORIES } from './constants';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import DynamicFormRenderer from './DynamicFormRenderer';

interface WorldBuildingProps {
  project: Project;
  onUpdate: (project: Project) => void;
}

export default function WorldBuilding({ project, onUpdate }: WorldBuildingProps) {
  const [search, setSearch] = useState('');
  const [editingEntityId, setEditingEntityId] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<string[]>(WORLD_CATEGORIES);
  const [deletingEntityId, setDeletingEntityId] = useState<string | null>(null);

  // Listen for global add event
  useEffect(() => {
    const handler = (e: any) => {
      if (e.detail.tab === 'World') addEntity();
    };
    window.addEventListener('plotweave-add-item', handler);
    return () => window.removeEventListener('plotweave-add-item', handler);
  }, [project]);

  const filteredEntities = project.worldEntities.filter(e => 
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.category.toLowerCase().includes(search.toLowerCase()) ||
    e.data.some(b => b.value?.toLowerCase().includes(search.toLowerCase()))
  );

  const addEntity = (category: string = WORLD_CATEGORIES[0]) => {
    const worldTemplates = project.templates.filter(t => t.target === 'World');
    const defaultTemplate = worldTemplates[0];

    const newEntity: WorldEntity = {
      id: crypto.randomUUID(),
      name: 'New Entity',
      category,
      templateId: defaultTemplate?.id,
      data: defaultTemplate ? defaultTemplate.blocks.map(b => ({ ...b })) : []
    };
    onUpdate({ ...project, worldEntities: [...project.worldEntities, newEntity] });
    setEditingEntityId(newEntity.id);
  };

  const deleteEntity = (id: string) => {
    onUpdate({ ...project, worldEntities: project.worldEntities.filter(e => e.id !== id) });
    if (editingEntityId === id) setEditingEntityId(null);
    setDeletingEntityId(null);
  };

  const updateEntity = (id: string, updates: Partial<WorldEntity>) => {
    onUpdate({
      ...project,
      worldEntities: project.worldEntities.map(e => e.id === id ? { ...e, ...updates } : e)
    });
  };

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => 
      prev.includes(category) ? prev.filter(c => c !== category) : [...prev, category]
    );
  };

  const editingEntity = project.worldEntities.find(e => e.id === editingEntityId);

  return (
    <div className="h-full flex bg-[#FDFDFD] overflow-hidden">
      {/* List Area */}
      <div className="w-full md:w-96 border-r border-border bg-white flex flex-col shrink-0 z-10 transition-all">
        <div className="p-4 md:p-6 border-b border-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight font-display">Codex</h2>
            <button 
              onClick={() => addEntity()}
              className="p-2 bg-accent text-white rounded-xl hover:scale-105 active:scale-95 transition-all shadow-lg shadow-accent/20"
            >
              <Plus size={18} />
            </button>
          </div>
          
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-sub group-focus-within:text-accent transition-colors opacity-40" size={14} />
            <input 
              type="text" 
              placeholder="Search lore..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-accent-soft border border-border rounded-xl text-xs focus:outline-none focus:ring-4 focus:ring-accent/5 focus:border-accent transition-all font-medium"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button 
              onClick={() => setSearch('')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest whitespace-nowrap transition-all border",
                search === '' ? "bg-accent text-white border-accent" : "bg-white text-text-sub border-border hover:border-accent/40"
              )}
            >
              All
            </button>
            {WORLD_CATEGORIES.map(cat => (
              <button 
                key={cat}
                onClick={() => setSearch(cat)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest whitespace-nowrap transition-all border",
                  search === cat ? "bg-accent text-white border-accent" : "bg-white text-text-sub border-border hover:border-accent/40"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 space-y-2">
          {filteredEntities.map((entity) => (
            <motion.div
              layout
              key={entity.id}
              onClick={() => setEditingEntityId(entity.id)}
              className={cn(
                "p-4 rounded-2xl cursor-pointer transition-all flex items-center gap-4 group",
                editingEntityId === entity.id 
                  ? "bg-accent text-white shadow-xl shadow-accent/20" 
                  : "bg-transparent text-text-sub hover:bg-accent-soft hover:text-text-main"
              )}
            >
              <div className="w-12 h-12 rounded-xl bg-bg border border-border group-hover:border-accent/20 overflow-hidden flex-shrink-0 flex items-center justify-center">
                <Globe size={20} className={cn(editingEntityId === entity.id ? "text-white" : "text-accent")} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold truncate text-sm">{entity.name}</div>
                <div className={cn(
                  "text-[10px] font-bold uppercase tracking-widest truncate opacity-60",
                  editingEntityId === entity.id ? "text-white/60" : "text-text-sub"
                )}>
                  {entity.category}
                </div>
              </div>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setDeletingEntityId(entity.id);
                }}
                className={cn(
                  "p-2 rounded-lg transition-all opacity-0 group-hover:opacity-100",
                  editingEntityId === entity.id ? "hover:bg-white/10" : "hover:bg-red-50 hover:text-red-500"
                )}
              >
                <Trash2 size={14} />
              </button>
            </motion.div>
          ))}
          
          {filteredEntities.length === 0 && (
            <div className="py-20 text-center opacity-20">
              <Globe size={48} className="mx-auto mb-4" />
              <p className="text-xs font-bold uppercase tracking-widest">No entries found</p>
            </div>
          )}
        </div>
      </div>

      {/* Detail Area */}
      <div className="flex-1 overflow-auto bg-white">
        <AnimatePresence mode="wait">
          {editingEntity ? (
            <motion.div 
              key={editingEntity.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-4xl mx-auto px-6 md:px-12 py-12 md:py-20"
            >
               <button 
                onClick={() => setEditingEntityId(null)}
                className="md:hidden flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-text-sub mb-8"
              >
                <ArrowLeft size={16} /> Back to Codex
              </button>

              <div className="mb-16">
                <div className="flex flex-col gap-6">
                  <div className="group">
                    <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-primary mb-3">Lore Entry Name</label>
                    <input 
                      type="text" 
                      value={editingEntity.name}
                      onChange={(e) => updateEntity(editingEntity.id, { name: e.target.value })}
                      className="w-full px-0 py-2 border-b-2 border-border focus:border-accent bg-transparent text-4xl md:text-5xl font-bold tracking-tight outline-none transition-all font-display"
                      placeholder="Name this place, thing, or law..."
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-8">
                    <div className="group">
                      <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-text-sub mb-3 opacity-40">Classification</label>
                      <select 
                        value={editingEntity.category}
                        onChange={(e) => updateEntity(editingEntity.id, { category: e.target.value })}
                        className="w-full px-4 py-3 bg-accent-soft border border-border rounded-xl text-xs font-bold uppercase tracking-widest outline-none focus:ring-4 focus:ring-accent/5 focus:border-accent transition-all cursor-pointer"
                      >
                        {WORLD_CATEGORIES.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-12">
                <DynamicFormRenderer 
                  blocks={editingEntity.data}
                  project={project}
                  onChange={(newData) => updateEntity(editingEntity.id, { data: newData })}
                />
              </div>
            </motion.div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-text-sub p-12 text-center">
               <div className="w-24 h-24 bg-accent-soft rounded-full flex items-center justify-center mb-8">
                 <Globe size={48} className="opacity-20" />
               </div>
               <h3 className="text-2xl font-bold mb-3 tracking-tight">Expand the Universe</h3>
               <p className="text-lg font-serif italic max-w-sm opacity-60">Locations, items, laws, and lore. Document the rules of your world.</p>
               <button 
                 onClick={() => addEntity()}
                 className="mt-10 px-10 py-4 bg-accent text-white rounded-[1.5rem] font-bold hover:shadow-2xl hover:shadow-accent/20 transition-all"
               >
                 Create New Entry
               </button>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingEntityId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[2.5rem] w-full max-w-sm overflow-hidden shadow-2xl relative"
            >
              <div className="p-10 text-center">
                <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mx-auto mb-8 rotate-3">
                  <Trash2 size={40} />
                </div>
                <h3 className="text-2xl font-bold tracking-tight mb-3">Destroy Record?</h3>
                <p className="text-sm text-text-sub mb-10 leading-relaxed">
                  This will erase <strong>{project.worldEntities.find(e => e.id === deletingEntityId)?.name}</strong> from the world's chronology. This action is irreversible.
                </p>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => deleteEntity(deletingEntityId)}
                    className="w-full py-5 bg-red-500 text-white font-bold rounded-2xl hover:bg-red-600 transition-all shadow-xl shadow-red-500/20 active:scale-[0.98]"
                  >
                    Erase from History
                  </button>
                  <button
                    onClick={() => setDeletingEntityId(null)}
                    className="w-full py-5 bg-bg text-text-sub font-bold rounded-2xl hover:bg-border transition-all active:scale-[0.98]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
