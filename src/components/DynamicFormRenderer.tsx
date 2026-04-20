/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Star, Link as LinkIcon, Image as ImageIcon, Palette } from 'lucide-react';
import { TemplateBlock, Project } from '../types';
import { cn } from '../lib/utils';

interface DynamicFormRendererProps {
  blocks: TemplateBlock[];
  onChange?: (blocks: TemplateBlock[]) => void;
  readOnly?: boolean;
  project: Project;
}

export default function DynamicFormRenderer({ blocks, onChange, readOnly, project }: DynamicFormRendererProps) {
  const handleBlockChange = (id: string, value: any) => {
    if (!onChange) return;
    const newBlocks = blocks.map(b => b.id === id ? { ...b, value } : b);
    onChange(newBlocks);
  };

  const renderBlock = (block: TemplateBlock) => {
    const isValueEmpty = block.value === undefined || block.value === '' || (Array.isArray(block.value) && block.value.length === 0);
    
    if (readOnly && isValueEmpty) return null;

    return (
      <div key={block.id} className="space-y-4">
        <label className="block text-2xl font-bold tracking-tight text-text-main">
          {block.label}
        </label>
        
        {readOnly ? (
          <div className="text-xl font-serif leading-relaxed italic text-text-main opacity-80 whitespace-pre-wrap">
            {renderReadOnlyValue(block)}
          </div>
        ) : (
          renderInput(block)
        )}
      </div>
    );
  };

  const renderReadOnlyValue = (block: TemplateBlock) => {
    switch (block.type) {
      case 'Rating Bar':
        return (
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map(star => (
              <Star 
                key={star} 
                size={14} 
                className={cn(star <= (block.value || 0) ? "fill-accent text-accent" : "text-border")} 
              />
            ))}
          </div>
        );
      case 'Image':
        return block.value ? (
          <img src={block.value} alt={block.label} className="max-w-full rounded-lg border border-border" referrerPolicy="no-referrer" />
        ) : null;
      case 'Entity Linker':
        const entity = project.worldEntities.find(e => e.id === block.value) || project.characters.find(c => c.id === block.value);
        return entity ? (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-bg border border-border rounded-lg w-fit">
            <LinkIcon size={12} className="text-accent" />
            <span className="font-bold text-xs">{entity.name}</span>
          </div>
        ) : null;
      case 'Color Picker':
        return (
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full border border-border" style={{ backgroundColor: block.value }} />
            <span className="text-xs font-mono">{block.value}</span>
          </div>
        );
      default:
        return <p className="whitespace-pre-wrap">{block.value}</p>;
    }
  };

  const renderInput = (block: TemplateBlock) => {
    switch (block.type) {
      case 'Short Text':
        return (
          <input 
            type="text" 
            value={block.value || ''}
            onChange={(e) => handleBlockChange(block.id, e.target.value)}
            className="w-full px-6 py-4 bg-accent-soft border border-border rounded-xl text-md font-bold text-text-main outline-none focus:border-accent transition-all"
            placeholder={`Enter ${block.label.toLowerCase()}...`}
          />
        );
      case 'Long Text':
        return (
          <textarea 
            value={block.value || ''}
            onChange={(e) => handleBlockChange(block.id, e.target.value)}
            className="w-full p-8 md:p-10 bg-accent-soft border border-border rounded-[2rem] text-lg font-serif leading-relaxed italic outline-none focus:ring-8 focus:ring-accent/5 transition-all min-h-[250px] resize-none"
            placeholder={`Enter ${block.label.toLowerCase()}...`}
          />
        );
      case 'Rating Bar':
        return (
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                onClick={() => handleBlockChange(block.id, star)}
                className="hover:scale-110 transition-transform"
              >
                <Star 
                  size={20} 
                  className={cn(star <= (block.value || 0) ? "fill-accent text-accent" : "text-border")} 
                />
              </button>
            ))}
          </div>
        );
      case 'Image':
        return (
          <div className="space-y-3">
            <input 
              type="text" 
              value={block.value || ''}
              onChange={(e) => handleBlockChange(block.id, e.target.value)}
              className="w-full px-4 py-2 bg-sidebar border border-border rounded-lg focus:outline-none focus:border-accent text-sm"
              placeholder="Paste image URL..."
            />
            {block.value && (
              <div className="relative group w-fit">
                <img src={block.value} alt="Preview" className="h-32 rounded-lg border border-border" referrerPolicy="no-referrer" />
                <button 
                  onClick={() => handleBlockChange(block.id, '')}
                  className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <ImageIcon size={14} />
                </button>
              </div>
            )}
          </div>
        );
      case 'Entity Linker':
        return (
          <select 
            value={block.value || ''}
            onChange={(e) => handleBlockChange(block.id, e.target.value)}
            className="w-full px-4 py-2 bg-sidebar border border-border rounded-lg focus:outline-none focus:border-accent text-sm"
          >
            <option value="">Select an entity...</option>
            <optgroup label="Characters">
              {project.characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </optgroup>
            <optgroup label="World Lore">
              {project.worldEntities.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </optgroup>
          </select>
        );
      case 'Color Picker':
        return (
          <div className="flex gap-3 items-center">
            <input 
              type="color" 
              value={block.value || '#000000'}
              onChange={(e) => handleBlockChange(block.id, e.target.value)}
              className="w-10 h-10 rounded-lg border border-border cursor-pointer"
            />
            <input 
              type="text" 
              value={block.value || '#000000'}
              onChange={(e) => handleBlockChange(block.id, e.target.value)}
              className="px-3 py-2 bg-sidebar border border-border rounded-lg focus:outline-none focus:border-accent text-xs font-mono w-24"
            />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-8">
      {blocks.map(renderBlock)}
    </div>
  );
}
