/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  Plus, 
  Search, 
  User, 
  Users,
  Trash2, 
  ChevronRight, 
  ChevronDown,
  X,
  Image as ImageIcon,
  MoreHorizontal,
  ArrowLeft,
  Heart,
  Brain,
  History,
  Network,
  Baby,
  UserRound,
  Sword,
  Sparkles,
  Zap,
  Crown,
  Skull,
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
  RefreshCw,
  Clock as ClockIcon,
  ArrowRightLeft,
  ArrowRight
} from 'lucide-react';
import { Project, Character, TemplateBlock, Relationship, CharacterPlaceholderType } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import DynamicFormRenderer from './DynamicFormRenderer';
import RelationshipMap from './RelationshipMap';

const RELATIONSHIP_GROUPS = {
  'Family': ['Mother', 'Father', 'Parent', 'Sibling', 'Son', 'Daughter', 'Child'],
  'Friends & Allies': ['Friend', 'Ally', 'Lover', 'Mentor', 'Acquaintance'],
  'Enemies & Rivals': ['Enemy', 'Rival'],
  'Other': ['Stranger', 'Other']
};

const RELATIONSHIP_TYPES = Object.values(RELATIONSHIP_GROUPS).flat();

interface CharacterProfilesProps {
  project: Project;
  onUpdate: (project: Project) => void;
}

export default function CharacterProfiles({ project, onUpdate }: CharacterProfilesProps) {
  const [search, setSearch] = useState('');
  const [editingCharacterId, setEditingCharacterId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'Identity' | 'Relationships'>('Identity');
  const [expandedSections, setExpandedSections] = useState<string[]>(['identity', 'physical', 'psychology', 'custom']);
  const [showMap, setShowMap] = useState(false);
  const [isZenMode, setIsZenMode] = useState(false);
  const [zenStyles, setZenStyles] = useState({
    fontSize: 'text-2xl',
    textAlign: 'text-left' as const,
    fontWeight: 'normal',
    textDecoration: 'none',
    fontFamily: 'font-serif'
  });
  
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [isSelectingConnection, setIsSelectingConnection] = useState(false);
  const [deletingCharacterId, setDeletingCharacterId] = useState<string | null>(null);

  useEffect(() => {
    if (!isZenMode) return;
    const interval = setInterval(() => {
      setSaveStatus('saving');
      // Simulated persistence heartbeat
      setTimeout(() => {
        setSaveStatus('saved');
        setLastSaved(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }, 1500);
    }, 30000);
    return () => clearInterval(interval);
  }, [isZenMode]);

  // Listen for global add event
  useEffect(() => {
    const handler = (e: any) => {
      if (e.detail.tab === 'Characters') addCharacter();
    };
    window.addEventListener('plotweave-add-item', handler);
    return () => window.removeEventListener('plotweave-add-item', handler);
  }, [project]);

  const filteredCharacters = project.characters.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.role.toLowerCase().includes(search.toLowerCase())
  );

  const addCharacter = () => {
    const characterTemplates = project.templates.filter(t => t.target === 'Characters');
    const defaultTemplate = characterTemplates[0];

    const newCharacter: Character = {
      id: crypto.randomUUID(),
      name: 'New Character',
      role: 'Protagonist',
      placeholderType: 'Neutral',
      templateId: defaultTemplate?.id,
      data: defaultTemplate ? defaultTemplate.blocks.map(b => ({ ...b })) : [],
      relationships: []
    };
    onUpdate({ ...project, characters: [newCharacter, ...project.characters] });
    setEditingCharacterId(newCharacter.id);
  };

  const deleteCharacter = (id: string) => {
    const updatedCharacters = project.characters
      .filter(c => c.id !== id)
      .map(c => ({
        ...c,
        relationships: c.relationships?.filter(r => r.targetId !== id || r.targetType !== 'Character')
      }));
    
    onUpdate({ ...project, characters: updatedCharacters });
    if (editingCharacterId === id) setEditingCharacterId(null);
    setDeletingCharacterId(null);
  };

  const updateCharacter = (id: string, updates: Partial<Character>) => {
    let updatedCharacters = project.characters.map(c => c.id === id ? { ...c, ...updates } : c);

    // If gender changed, update reciprocal mutual family relationships
    if (updates.gender !== undefined) {
      updatedCharacters = updatedCharacters.map(c => {
        if (c.id !== id) {
          // Find any mutual relationship pointing TO the character whose gender changed
          const mutualRelToThis = c.relationships?.find(r => r.targetId === id && r.isMutual);
          if (mutualRelToThis) {
             const type = mutualRelToThis.type;
             const isParent = ['Mother', 'Father', 'Parent'].includes(type);
             const isChild = ['Son', 'Daughter', 'Child'].includes(type);
             
             let newType = type;
             if (isParent) {
               if (updates.gender === 'Male') newType = 'Father';
               else if (updates.gender === 'Female') newType = 'Mother';
               else newType = 'Parent';
             } else if (isChild) {
               if (updates.gender === 'Male') newType = 'Son';
               else if (updates.gender === 'Female') newType = 'Daughter';
               else newType = 'Child';
             }

             if (newType !== type) {
               return {
                 ...c,
                 relationships: c.relationships?.map(r => r.id === mutualRelToThis.id ? { ...r, type: newType } : r)
               };
             }
          }
        }
        return c;
      });
    }

    onUpdate({
      ...project,
      characters: updatedCharacters
    });
  };

  const addRelationship = (characterId: string, targetId: string) => {
    const char = project.characters.find(c => c.id === characterId);
    if (!char) return;
    
    // Check if relationship already exists
    const exists = char.relationships?.some(r => r.targetId === targetId);
    if (exists) {
      alert(`${char.name} already has a connection with this character.`);
      return;
    }

    const newRelationship: Relationship = {
      id: crypto.randomUUID(),
      targetId,
      targetType: 'Character',
      type: 'Ally'
    };
    
    const relationships = char.relationships || [];
    updateCharacter(characterId, { relationships: [...relationships, newRelationship] });
    setIsSelectingConnection(false);
  };

  const updateRelationship = (characterId: string, relId: string, updates: Partial<Relationship>) => {
    const char = project.characters.find(c => c.id === characterId);
    if (!char) return;
    
    const oldRel = char.relationships?.find(r => r.id === relId);
    if (!oldRel) return;

    const newRel = { ...oldRel, ...updates };
    
    let updatedCharacters = project.characters.map(c => {
      if (c.id === characterId) {
        return {
          ...c,
          relationships: c.relationships?.map(r => r.id === relId ? newRel : r)
        };
      }
      return c;
    });

    // Handle Mutual Logic
    if (newRel.isMutual && newRel.targetId && newRel.targetType === 'Character') {
      const sourceChar = char; // characterId is char
      
      updatedCharacters = updatedCharacters.map(c => {
        if (c.id === newRel.targetId) {
          // Determine reciprocal type based on source character's gender
          let reciprocalType = newRel.type;
          const isParent = ['Mother', 'Father', 'Parent'].includes(newRel.type);
          const isChild = ['Son', 'Daughter', 'Child'].includes(newRel.type);

          if (isParent) {
            if (sourceChar.gender === 'Male') reciprocalType = 'Son';
            else if (sourceChar.gender === 'Female') reciprocalType = 'Daughter';
            else reciprocalType = 'Child';
          } else if (isChild) {
            if (sourceChar.gender === 'Male') reciprocalType = 'Father';
            else if (sourceChar.gender === 'Female') reciprocalType = 'Mother';
            else reciprocalType = 'Parent';
          }

          // Check if target already has a relationship back to this character
          const existingReciprocal = c.relationships?.find(r => r.targetId === characterId);
          
          if (existingReciprocal) {
             return {
               ...c,
               relationships: c.relationships?.map(r => 
                 r.id === existingReciprocal.id ? { ...r, type: reciprocalType, isMutual: true } : r
               )
             };
          } else {
            const newBackRel: Relationship = {
              id: crypto.randomUUID(),
              targetId: characterId,
              targetType: 'Character',
              type: reciprocalType,
              isMutual: true
            };
            return {
              ...c,
              relationships: [...(c.relationships || []), newBackRel]
            };
          }
        }
        return c;
      });
    }

    onUpdate({
      ...project,
      characters: updatedCharacters
    });
  };

  const deleteRelationship = (characterId: string, relId: string) => {
    const char = project.characters.find(c => c.id === characterId);
    if (!char) return;
    
    const relToDelete = char.relationships?.find(r => r.id === relId);
    let updatedCharacters = project.characters.map(c => {
      if (c.id === characterId) {
        return {
          ...c,
          relationships: c.relationships?.filter(r => r.id !== relId)
        };
      }
      return c;
    });

    // If it was mutual, we might want to un-mutual the other side
    if (relToDelete?.isMutual && relToDelete.targetId) {
      updatedCharacters = updatedCharacters.map(c => {
        if (c.id === relToDelete.targetId) {
          return {
            ...c,
            relationships: c.relationships?.map(r => 
              r.targetId === characterId ? { ...r, isMutual: false } : r
            )
          };
        }
        return c;
      });
    }

    onUpdate({
      ...project,
      characters: updatedCharacters
    });
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => 
      prev.includes(section) ? prev.filter(s => s !== section) : [...prev, section]
    );
  };

  const editingCharacter = project.characters.find(c => c.id === editingCharacterId);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (editingCharacterId && acceptedFiles[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        updateCharacter(editingCharacterId, { image: reader.result as string });
      };
      reader.readAsDataURL(acceptedFiles[0]);
    }
  }, [editingCharacterId, project.characters]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false
  } as any);

  return (
    <div className="h-full flex bg-bg overflow-hidden relative">
      {/* Sidebar List */}
      <div className={cn(
        "w-80 border-r border-border bg-white flex flex-col shrink-0 transition-transform md:translate-x-0 z-20",
        editingCharacterId && "hidden md:flex"
      )}>
        <div className="p-8 border-b border-border space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold tracking-tight">The Cast</h3>
            <button 
              onClick={addCharacter}
              className="p-2 bg-accent text-white rounded-xl shadow-lg shadow-accent/20 hover:scale-105 transition-all"
            >
              <Plus size={18} />
            </button>
          </div>
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-sub opacity-40 group-focus-within:text-accent group-focus-within:opacity-100 transition-all" size={14} />
            <input 
              type="text" 
              placeholder="Search by name or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-accent-soft border border-border rounded-xl pl-10 pr-4 py-2.5 text-xs font-bold uppercase tracking-widest outline-none focus:border-accent transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 space-y-2">
          {/* New Character Button as List Item */}
          <motion.div
            layout
            onClick={addCharacter}
            className="p-4 rounded-2xl cursor-pointer transition-all flex items-center gap-4 bg-accent-soft text-accent border border-dashed border-accent/20 hover:border-accent hover:bg-accent/5"
          >
            <div className="w-12 h-12 rounded-xl bg-white border border-border flex items-center justify-center">
              <Plus size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-sm">New Character</div>
              <div className="text-[10px] font-bold uppercase tracking-widest opacity-60">Recruit Actor</div>
            </div>
          </motion.div>

          {filteredCharacters.map((char) => (
            <motion.div
              layout
              key={char.id}
              onClick={() => setEditingCharacterId(char.id)}
              className={cn(
                "p-4 rounded-2xl cursor-pointer transition-all flex items-center gap-4 group",
                editingCharacterId === char.id 
                  ? "bg-accent text-white shadow-xl shadow-accent/20" 
                  : "bg-transparent text-text-sub hover:bg-accent-soft hover:text-text-main"
              )}
            >
              <div className="w-12 h-12 rounded-xl bg-bg border border-border group-hover:border-accent/20 overflow-hidden flex-shrink-0 relative">
                {char.image ? (
                  <img src={char.image} alt={char.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-accent/20">
                    <CharacterPlaceholder icon={char.placeholderType} size={24} />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold truncate text-sm">{char.name || 'Unnamed Actor'}</div>
                <div className={cn(
                  "text-[10px] font-bold uppercase tracking-widest truncate opacity-60",
                  editingCharacterId === char.id ? "text-white/60" : "text-text-sub"
                )}>
                  {char.role || 'Supporting'}{char.gender ? ` • ${char.gender}` : ''}
                </div>
              </div>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setDeletingCharacterId(char.id);
                }}
                className={cn(
                  "p-2 rounded-lg transition-all opacity-40 group-hover:opacity-100",
                  editingCharacterId === char.id ? "hover:bg-white/10" : "hover:bg-red-50 hover:text-red-500"
                )}
              >
                <Trash2 size={14} />
              </button>
            </motion.div>
          ))}
          
          {filteredCharacters.length === 0 && (
            <div className="py-20 text-center opacity-20">
              <Users size={48} className="mx-auto mb-4" />
              <p className="text-xs font-bold uppercase tracking-widest">No actors found</p>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-border">
          <button 
            onClick={() => setShowMap(true)}
            className="w-full px-4 py-3 bg-accent-soft text-accent border border-border rounded-xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-accent hover:text-white transition-all flex items-center justify-center gap-2"
          >
            <Network size={16} /> Relationship Map
          </button>
        </div>
      </div>

      {/* Detail Area */}
      <div className="flex-1 overflow-auto bg-white">
        <AnimatePresence mode="wait">
          {editingCharacter ? (
            <motion.div 
              key={editingCharacter.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-4xl mx-auto px-6 md:px-12 py-12 md:py-20"
            >

              <div className="flex items-center justify-between mb-12">
                <button 
                  onClick={() => setEditingCharacterId(null)}
                  className="flex items-center gap-2 px-6 py-2.5 bg-accent-soft text-accent rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-accent hover:text-white transition-all group"
                >
                  <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> 
                  <span className="hidden md:inline">Back to Cast</span>
                  <span className="md:hidden">Back</span>
                </button>

                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setEditingCharacterId(null)}
                    className="flex items-center gap-2 px-8 py-3 bg-accent text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.25em] shadow-xl shadow-accent/30 hover:scale-105 active:scale-95 transition-all"
                  >
                    <Save size={16} /> Save Profile
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-12 mb-16">
                <div className="flex flex-col md:flex-row gap-12">
                  {/* Left Column: Portrait & Tone */}
                  <div className="w-full md:w-72 shrink-0 space-y-8">
                    <div 
                      {...getRootProps()} 
                      className={cn(
                        "w-full aspect-[3/4] bg-accent-soft rounded-[2.5rem] border-2 border-dashed overflow-hidden relative group cursor-pointer shadow-lg transition-all",
                        isDragActive ? "border-accent bg-accent/5 scale-[1.02]" : "border-border hover:border-accent"
                      )}
                    >
                      <input {...getInputProps()} />
                      {editingCharacter.image ? (
                        <img src={editingCharacter.image} alt={editingCharacter.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-text-sub opacity-20">
                          <CharacterPlaceholder icon={editingCharacter.placeholderType} size={64} />
                          <span className="text-[10px] font-black uppercase tracking-widest mt-4">Cast Portrait</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-accent/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white px-6 text-center">
                        <Plus size={32} className="mb-2" />
                        <p className="text-[10px] font-bold uppercase tracking-widest">Upload Portrait</p>
                        <p className="text-[8px] opacity-60 mt-1 uppercase tracking-tighter">or drag and drop here</p>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-3xl border border-border shadow-sm">
                      <div className="flex items-center gap-3 mb-2 px-1">
                        <ImageIcon size={14} className="text-text-sub opacity-40" />
                        <span className="text-[8px] font-black uppercase tracking-widest text-text-sub opacity-40">Portrait URL Source</span>
                      </div>
                      <input 
                        type="text"
                        placeholder="https://www.pinterest.com/pin/..."
                        className="w-full bg-accent-soft border border-border rounded-xl px-4 py-2 text-[10px] font-medium outline-none focus:border-accent transition-all text-text-main"
                        value={editingCharacter.image || ''}
                        onChange={(e) => updateCharacter(editingCharacter.id, { image: e.target.value })}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  </div>

                  {/* Right Column: Name & Core Stats */}
                  <div className="flex-1 space-y-10">
                    <div className="flex items-start justify-between gap-6">
                      <div className="flex-1">
                        <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-accent mb-3">Character's Registry Name</label>
                        <input 
                          type="text" 
                          value={editingCharacter.name}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => updateCharacter(editingCharacter.id, { name: e.target.value })}
                          className={cn(
                            "w-full px-0 py-2 border-b-2 border-border focus:border-accent bg-transparent text-5xl md:text-6xl font-bold tracking-tight outline-none transition-all font-display",
                            editingCharacter.name === 'New Character' && "text-text-sub/40"
                          )}
                          placeholder="Character..."
                        />
                      </div>
                      <button 
                        onClick={() => setShowMap(true)}
                        className="p-5 bg-accent-soft text-accent rounded-[1.5rem] border border-border hover:bg-accent hover:text-white transition-all shadow-sm"
                      >
                        <Network size={28} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-8">
                       <div className="space-y-4">
                        <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-text-sub opacity-40">Narrative Role</label>
                        <select 
                          value={editingCharacter.role}
                          onChange={(e) => updateCharacter(editingCharacter.id, { role: e.target.value as any })}
                          className="w-full px-5 py-4 bg-accent-soft border border-border rounded-2xl text-[11px] font-black uppercase tracking-widest outline-none focus:ring-8 focus:ring-accent/5 focus:border-accent transition-all cursor-pointer appearance-none"
                        >
                          <option>PROTAGONIST</option>
                          <option>ANTAGONIST</option>
                          <option>SUPPORTING</option>
                          <option>CAMEO</option>
                        </select>
                      </div>
                      <div className="space-y-4">
                        <label className="block text-[10px] font-black uppercase tracking-[0.25em] text-text-sub opacity-40">Estimated Age</label>
                        <input 
                          type="text" 
                          value={editingCharacter.age || ''}
                          onChange={(e) => updateCharacter(editingCharacter.id, { age: e.target.value })}
                          className="w-full px-5 py-4 bg-accent-soft border border-border rounded-2xl text-xs font-bold outline-none focus:ring-8 focus:ring-accent/5 focus:border-accent transition-all"
                          placeholder="E.G. 24"
                        />
                      </div>
                    </div>

                  </div>
                </div>

                {/* Relocated Relationships Section */}
                <section className="space-y-10 pt-10 border-t border-border">
                  <div className="flex items-center justify-between">
                     <div className="space-y-1">
                       <h4 className="text-3xl font-bold tracking-tight">Relationships</h4>
                       <p className="text-[10px] font-black uppercase tracking-widest text-text-sub opacity-40">Character Connection Database</p>
                     </div>
                     <button 
                       onClick={() => {
                         const others = project.characters.filter(c => c.id !== editingCharacter.id);
                         if (others.length === 0) {
                           alert("Create at least two characters before recruiting connection");
                         } else {
                           setIsSelectingConnection(true);
                         }
                       }}
                       className="px-8 py-3 bg-accent text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-105 hover:shadow-xl hover:shadow-accent/20 transition-all flex items-center gap-3"
                     >
                       <Plus size={18} /> Recruit Connection
                     </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {editingCharacter.relationships?.map((rel) => {
                      const targetChar = project.characters.find(c => c.id === rel.targetId);
                      return (
                        <div key={rel.id} className="p-8 bg-accent-soft border border-border rounded-[2.5rem] flex flex-col gap-8 group/rel transition-all hover:bg-white hover:shadow-2xl hover:shadow-accent/5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-6 flex-1">
                              <div className="w-16 h-16 rounded-2xl bg-white border border-border overflow-hidden shrink-0 shadow-sm">
                                {targetChar?.image ? (
                                  <img src={targetChar.image} alt={targetChar.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-accent/20">
                                    <CharacterPlaceholder icon={targetChar?.placeholderType} size={24} />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <select 
                                  value={rel.targetId}
                                  onChange={(e) => updateRelationship(editingCharacter.id, rel.id, { targetId: e.target.value })}
                                  className="w-full bg-transparent text-lg font-bold focus:outline-none transition-all outline-none truncate"
                                >
                                  <option value="">Select Character...</option>
                                  {project.characters.filter(c => c.id !== editingCharacter.id).map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                  ))}
                                </select>
                                <div className="text-[10px] font-black uppercase tracking-widest text-accent mt-1">Registry Link</div>
                              </div>
                            </div>
                            
                            <div className="flex gap-2">
                              {targetChar && (
                                <button 
                                  onClick={() => setEditingCharacterId(targetChar.id)}
                                  className="p-3 bg-white border border-border rounded-xl text-text-sub hover:text-accent transition-all"
                                  title="Expand Link"
                                >
                                  <ChevronRight size={20} />
                                </button>
                              )}
                              <button 
                                onClick={() => deleteRelationship(editingCharacter.id, rel.id)}
                                className="p-3 text-text-sub hover:text-red-500 opacity-40 group-hover/rel:opacity-100 transition-all"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="flex-1 space-y-2">
                              <label className="block text-[8px] font-black uppercase tracking-widest text-text-sub opacity-40">Relationship Status</label>
                              <select 
                                value={RELATIONSHIP_TYPES.includes(rel.type) ? rel.type : 'Other'}
                                onChange={(e) => updateRelationship(editingCharacter.id, rel.id, { type: e.target.value })}
                                className="w-full bg-white border border-border rounded-xl px-5 py-3 text-xs font-bold outline-none focus:border-accent transition-all"
                              >
                                {Object.entries(RELATIONSHIP_GROUPS).map(([group, types]) => (
                                  <optgroup key={group} label={group}>
                                    {types.map(t => <option key={t} value={t}>{t}</option>)}
                                  </optgroup>
                                ))}
                              </select>
                            </div>
                            {rel.type === 'Other' && (
                              <div className="flex-1 space-y-2">
                                <label className="block text-[8px] font-black uppercase tracking-widest text-text-sub opacity-40">Custom Designation</label>
                                <input 
                                  type="text"
                                  placeholder="Define bond..."
                                  className="w-full bg-white border border-border rounded-xl px-5 py-3 text-xs font-bold outline-none focus:border-accent transition-all"
                                  value={rel.type}
                                  onChange={(e) => updateRelationship(editingCharacter.id, rel.id, { type: e.target.value })}
                                />
                              </div>
                            )}
                            <div className="space-y-2">
                              <label className="block text-[8px] font-black uppercase tracking-widest text-text-sub opacity-40">Behavior</label>
                              <button 
                                onClick={() => updateRelationship(editingCharacter.id, rel.id, { isMutual: !rel.isMutual })}
                                className={cn(
                                  "px-4 py-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2",
                                  rel.isMutual 
                                    ? "bg-accent text-white border-accent shadow-md shadow-accent/20" 
                                    : "bg-white border-border text-text-sub hover:border-accent/40"
                                )}
                              >
                                {rel.isMutual ? <ArrowRightLeft size={12} /> : <ArrowRight size={12} />}
                                {rel.isMutual ? 'Mutual' : 'One-Sided'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {(!editingCharacter.relationships || editingCharacter.relationships.length === 0) && (
                      <div className="col-span-full py-20 text-center border-2 border-dashed border-border rounded-[2.5rem] bg-accent-soft/20 flex flex-col items-center justify-center">
                        <Network size={64} className="text-accent opacity-20 mb-4" />
                        <p className="text-sm font-bold text-text-sub opacity-40">This character currently lacks social parameters.</p>
                        <p className="text-[10px] font-black uppercase tracking-widest mt-4 text-accent">Tap 'Recruit Connection' to define narrative bonds</p>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Extended Tabs remains for Bio and custom traits */}
              <div className="space-y-12">
                <div className="flex gap-10 border-b border-border mb-12 overflow-x-auto whitespace-nowrap scrollbar-hide">
                  <button 
                    onClick={() => setActiveTab('Identity')}
                    className={cn(
                      "pb-4 text-[10px] font-black uppercase tracking-[0.25em] border-b-2 transition-all",
                      activeTab === 'Identity' ? "border-accent text-text-main" : "border-transparent text-text-sub hover:text-text-main"
                    )}
                  >
                    Biography
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  {activeTab === 'Identity' && (
                    <motion.div 
                      key="identity"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-12"
                    >
                      <section>
                        <div className="flex items-center justify-between mb-6">
                          <h4 className="text-2xl font-bold tracking-tight flex items-center gap-3">
                            <History className="text-primary" size={20} />
                            Personal Narrative
                          </h4>
                          <button 
                            onClick={() => setIsZenMode(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-accent-soft border border-border rounded-xl text-[10px] font-black uppercase tracking-widest hover:border-accent transition-all group"
                          >
                            <Maximize2 size={12} className="group-hover:scale-110 transition-transform" />
                            Focus Mode
                          </button>
                        </div>
                        <textarea 
                          value={editingCharacter.bio || ''}
                          onChange={(e) => updateCharacter(editingCharacter.id, { bio: e.target.value })}
                          className="w-full p-8 md:p-12 bg-accent-soft border border-border rounded-[2.5rem] text-xl font-serif leading-relaxed italic outline-none focus:ring-8 focus:ring-accent/5 transition-all min-h-[400px]"
                          placeholder="Tell the story of their life, their struggles, and their triumphs..."
                        />
                      </section>

                      {/* Character Custom Data from Dynamic Form */}
                      <section className="space-y-6">
                        <div className="grid grid-cols-1 gap-12">
                          {editingCharacter.data && (
                            <DynamicFormRenderer 
                              blocks={editingCharacter.data}
                              project={project}
                              onChange={(blocks) => updateCharacter(editingCharacter.id, { data: blocks })}
                            />
                          )}
                        </div>
                      </section>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-text-sub p-12 text-center">
               <div className="w-24 h-24 bg-accent-soft rounded-full flex items-center justify-center mb-8">
                 <Users size={48} className="opacity-20" />
               </div>
               <h3 className="text-2xl font-bold mb-3 tracking-tight">Select an Actor</h3>
               <p className="text-lg font-serif italic max-w-sm opacity-60">Every narrative needs a cast to weave its events. Choose an actor or recruit a new face.</p>
               <button 
                 onClick={addCharacter}
                 className="mt-10 px-10 py-4 bg-accent text-white rounded-[1.5rem] font-bold hover:shadow-2xl hover:shadow-accent/20 transition-all"
               >
                 Cast New Character
               </button>
            </div>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {showMap && (
          <RelationshipMap 
            project={project} 
            onClose={() => setShowMap(false)} 
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isZenMode && editingCharacter && (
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
                <h3 className="text-sm font-bold tracking-tight">{editingCharacter.name}</h3>
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-sub opacity-40 italic">Immersion mode active</p>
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
              {/* MS Word style Toolbar */}
              <div className="flex flex-wrap items-center gap-2 p-2 bg-white border border-border rounded-2xl shadow-xl shadow-accent/5 z-50">
                <div className="flex items-center gap-1 border-r border-border pr-2 mr-1">
                  <select 
                    value={zenStyles.fontFamily}
                    onChange={(e) => setZenStyles(s => ({ ...s, fontFamily: e.target.value }))}
                    className="bg-accent-soft border-none rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-widest outline-none cursor-pointer hover:bg-accent/10 transition-colors"
                  >
                    <option value="font-serif">Serif (Narrative)</option>
                    <option value="font-sans">Sans (Profile)</option>
                    <option value="font-mono">Mono (Technical)</option>
                  </select>
                </div>

                <div className="flex items-center gap-1 border-r border-border pr-2 mr-1">
                  <select 
                    value={zenStyles.fontSize}
                    onChange={(e) => setZenStyles(s => ({ ...s, fontSize: e.target.value }))}
                    className="bg-accent-soft border-none rounded-lg px-3 py-1.5 text-[10px] font-black outline-none cursor-pointer hover:bg-accent/10 transition-colors"
                  >
                    <option value="text-lg">18px</option>
                    <option value="text-xl">20px</option>
                    <option value="text-2xl">24px</option>
                    <option value="text-3xl">30px</option>
                    <option value="text-4xl">36px</option>
                  </select>
                </div>

                <div className="flex items-center gap-1 border-r border-border pr-2 mr-1">
                  <button 
                    onClick={() => setZenStyles(s => ({ ...s, fontWeight: s.fontWeight === 'bold' ? 'normal' : 'bold' }))}
                    className={cn(
                      "p-2 rounded-lg transition-all",
                      zenStyles.fontWeight === 'bold' ? "bg-accent text-white" : "hover:bg-accent-soft text-text-sub"
                    )}
                  >
                    <Bold size={14} />
                  </button>
                  <button 
                    onClick={() => setZenStyles(s => ({ ...s, textDecoration: s.textDecoration === 'underline' ? 'none' : 'underline' }))}
                    className={cn(
                      "p-2 rounded-lg transition-all",
                      zenStyles.textDecoration === 'underline' ? "bg-accent text-white" : "hover:bg-accent-soft text-text-sub"
                    )}
                  >
                    <Underline size={14} />
                  </button>
                </div>

                <div className="flex items-center gap-1 border-r border-border pr-2 mr-1">
                  <button 
                    onClick={() => setZenStyles(s => ({ ...s, textAlign: 'text-left' }))}
                    className={cn("p-2 rounded-lg transition-all", zenStyles.textAlign === 'text-left' ? "bg-accent text-white" : "hover:bg-accent-soft text-text-sub")}
                  >
                    <AlignLeft size={14} />
                  </button>
                  <button 
                    onClick={() => setZenStyles(s => ({ ...s, textAlign: 'text-center' }))}
                    className={cn("p-2 rounded-lg transition-all", zenStyles.textAlign === 'text-center' ? "bg-accent text-white" : "hover:bg-accent-soft text-text-sub")}
                  >
                    <AlignCenter size={14} />
                  </button>
                  <button 
                    onClick={() => setZenStyles(s => ({ ...s, textAlign: 'text-right' }))}
                    className={cn("p-2 rounded-lg transition-all", zenStyles.textAlign === 'text-right' ? "bg-accent text-white" : "hover:bg-accent-soft text-text-sub")}
                  >
                    <AlignRight size={14} />
                  </button>
                  <button 
                    onClick={() => setZenStyles(s => ({ ...s, textAlign: 'text-justify' }))}
                    className={cn("p-2 rounded-lg transition-all", zenStyles.textAlign === 'text-justify' ? "bg-accent text-white" : "hover:bg-accent-soft text-text-sub")}
                  >
                    <AlignJustify size={14} />
                  </button>
                </div>
                
                <div className="ml-auto px-4 flex items-center gap-2">
                  <Baseline size={12} className="text-accent opacity-40" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-text-sub opacity-40">Style HUD</span>
                </div>
              </div>

              <div className="flex-1 relative">
                <textarea 
                  autoFocus
                  value={editingCharacter.bio || ''}
                  onChange={(e) => updateCharacter(editingCharacter.id, { bio: e.target.value })}
                  className={cn(
                    "w-full h-full bg-transparent leading-[1.8] text-text-main outline-none resize-none px-4 selection:bg-accent/10 transition-all custom-scrollbar",
                    zenStyles.fontSize,
                    zenStyles.textAlign,
                    zenStyles.fontFamily,
                    zenStyles.fontWeight === 'bold' ? 'font-bold' : 'font-normal',
                    zenStyles.textDecoration === 'underline' ? 'underline' : 'no-underline'
                  )}
                  placeholder="The story begins here..."
                />
                
                {/* Decorative Elements */}
                <div className="absolute top-0 left-0 w-px h-full bg-border/20 -translate-x-8" />
                <div className="absolute top-0 right-0 w-px h-full bg-border/20 translate-x-8" />
              </div>

              <div className="flex items-center justify-between pt-8 border-t border-border/50 text-text-sub">
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Word Count</span>
                    <span className="text-sm font-bold">{(editingCharacter.bio || '').trim().split(/\s+/).filter(Boolean).length}</span>
                  </div>
                  <div className="flex items-center gap-2 pr-6 border-r border-border/50">
                    <span className="text-[10px] font-black uppercase tracking_widest opacity-40">Characters</span>
                    <span className="text-sm font-bold">{(editingCharacter.bio || '').length}</span>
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
                  Drafting with Plotweave
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isSelectingConnection && editingCharacter && (
          <div className="fixed inset-0 z-[400] flex items-center justify-center p-6 bg-accent/20 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl border border-border overflow-hidden"
            >
              <div className="p-10 border-b border-border bg-accent-soft flex justify-between items-center">
                <div>
                  <h3 className="text-2xl font-bold tracking-tight">Recruit Connection</h3>
                  <p className="text-[10px] font-black uppercase tracking-widest text-text-sub opacity-40 mt-1">Select an actor to link with {editingCharacter.name}</p>
                </div>
                <button 
                  onClick={() => setIsSelectingConnection(false)}
                  className="p-3 hover:bg-white rounded-2xl text-text-sub transition-all"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="p-8 max-h-[60vh] overflow-auto space-y-3">
                {project.characters
                  .filter(c => c.id !== editingCharacter.id)
                  .map(char => (
                    <div 
                      key={char.id}
                      onClick={() => addRelationship(editingCharacter.id, char.id)}
                      className="p-4 rounded-2xl border border-border hover:border-accent hover:bg-accent-soft cursor-pointer transition-all flex items-center gap-4 group"
                    >
                      <div className="w-12 h-12 rounded-xl bg-bg border border-border overflow-hidden shrink-0">
                        {char.image ? (
                          <img src={char.image} alt={char.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-accent/20">
                            <CharacterPlaceholder icon={char.placeholderType} size={24} />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-sm group-hover:text-accent transition-colors">{char.name}</div>
                        <div className="text-[10px] font-bold uppercase tracking-widest opacity-40">{char.role}</div>
                      </div>
                      <Plus className="text-accent opacity-0 group-hover:opacity-100 transition-opacity" size={18} />
                    </div>
                  ))}
              </div>
              <div className="p-8 bg-accent-soft/50 border-t border-border flex justify-end">
                <button 
                  onClick={() => setIsSelectingConnection(false)}
                  className="px-8 py-3 text-[10px] font-black uppercase tracking-widest text-text-sub hover:text-accent transition-all"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingCharacterId && (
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
                <h3 className="text-2xl font-bold tracking-tight mb-3">Erase Persona?</h3>
                <p className="text-sm text-text-sub mb-10 leading-relaxed">
                  This will permanently remove <strong>{project.characters.find(c => c.id === deletingCharacterId)?.name}</strong> and all their narrative connections. This cannot be undone.
                </p>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => deleteCharacter(deletingCharacterId)}
                    className="w-full py-5 bg-red-500 text-white font-bold rounded-2xl hover:bg-red-600 transition-all shadow-xl shadow-red-500/20 active:scale-[0.98]"
                  >
                    Yes, Erase Permanently
                  </button>
                  <button
                    onClick={() => setDeletingCharacterId(null)}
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

function CharacterPlaceholder({ icon, size }: { icon?: CharacterPlaceholderType, size: number }) {
  switch (icon) {
    case 'Man': return <User size={size} />;
    case 'Woman': return <UserRound size={size} />;
    case 'Kid': return <Baby size={size} />;
    case 'Elderly': return (
      <div className="relative">
        <User size={size} />
        <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 border border-border">
          <div className="w-2 h-2 bg-text-sub rounded-full opacity-40" />
        </div>
      </div>
    );
    case 'Warrior': return <Sword size={size} />;
    case 'Mage': return <Sparkles size={size} />;
    case 'Rogue': return <Zap size={size} />;
    case 'Noble': return <Crown size={size} />;
    case 'Villain': return <Skull size={size} />;
    default: return <User size={size} />;
  }
}

function CollapsibleSection({ title, isOpen, onToggle, children }: { title: string, isOpen: boolean, onToggle: () => void, children: React.ReactNode }) {
  return (
    <div className="bg-sidebar border border-border rounded-xl overflow-hidden">
      <button 
        onClick={onToggle}
        className="w-full px-6 py-4 flex justify-between items-center hover:bg-bg transition-colors"
      >
        <h4 className="font-bold text-[11px] uppercase tracking-widest text-text-sub">{title}</h4>
        {isOpen ? <ChevronDown size={16} className="text-text-sub" /> : <ChevronRight size={16} className="text-text-sub" />}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-border"
          >
            <div className="p-6">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
