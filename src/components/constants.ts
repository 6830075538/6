import { PlotCard, Template, BlockType } from "../types";

export const DEFAULT_TEMPLATES: Template[] = [
  {
    id: 'basic-hero',
    name: 'Basic Hero',
    target: 'Characters',
    blocks: [
      { id: '1', label: 'Goal', type: 'Long Text' },
      { id: '2', label: 'Flaw', type: 'Short Text' },
      { id: '3', label: 'Backstory', type: 'Long Text' },
      { id: '4', label: 'Power Level', type: 'Rating Bar' },
    ]
  },
  {
    id: 'world-location',
    name: 'World Location',
    target: 'World',
    blocks: [
      { id: '1', label: 'Climate', type: 'Short Text' },
      { id: '2', label: 'Population', type: 'Short Text' },
      { id: '3', label: 'History', type: 'Long Text' },
    ]
  }
];

export const AVAILABLE_BLOCKS: { type: BlockType; label: string; description: string }[] = [
  { type: 'Short Text', label: 'Short Text', description: 'Single line of text' },
  { type: 'Long Text', label: 'Long Text', description: 'Multiple lines of text' },
  { type: 'Rating Bar', label: 'Rating Bar', description: '1-5 star rating' },
  { type: 'Image', label: 'Image', description: 'Image URL or upload' },
  { type: 'Entity Linker', label: 'Entity Linker', description: 'Link to another character or location' },
  { type: 'Color Picker', label: 'Color Picker', description: 'Select a color' },
];

export const THREE_ACT_STRUCTURE: Partial<PlotCard>[] = [
  { title: "Inciting Incident", summary: "", status: "Draft" },
  { title: "Plot Point 1", summary: "", status: "Draft" },
  { title: "Midpoint", summary: "", status: "Draft" },
  { title: "Plot Point 2", summary: "", status: "Draft" },
  { title: "Climax", summary: "", status: "Draft" },
  { title: "Resolution", summary: "", status: "Draft" },
];

export const SAVE_THE_CAT_BEATS: Partial<PlotCard>[] = [
  { title: "Opening Image", summary: "", status: "Draft" },
  { title: "Theme Stated", summary: "", status: "Draft" },
  { title: "Set-up", summary: "", status: "Draft" },
  { title: "Catalyst", summary: "", status: "Draft" },
  { title: "Debate", summary: "", status: "Draft" },
  { title: "Break into Two", summary: "", status: "Draft" },
  { title: "B-Story", summary: "", status: "Draft" },
  { title: "Fun and Games", summary: "", status: "Draft" },
  { title: "Midpoint", summary: "", status: "Draft" },
  { title: "Bad Guys Close In", summary: "", status: "Draft" },
  { title: "All Is Lost", summary: "", status: "Draft" },
  { title: "Dark Night of the Soul", summary: "", status: "Draft" },
  { title: "Break into Three", summary: "", status: "Draft" },
  { title: "Finale", summary: "", status: "Draft" },
  { title: "Final Image", summary: "", status: "Draft" },
];

export const WORLD_CATEGORIES = [
  "Geography",
  "Culture",
  "Magic System",
  "History",
  "Technology",
  "Religion",
  "Other",
];

export const MAP_ICONS = [
  { type: 'City', label: 'City' },
  { type: 'Castle', label: 'Castle' },
  { type: 'Mountain', label: 'Mountain' },
  { type: 'Forest', label: 'Forest' },
  { type: 'Road', label: 'Road/Path' },
] as const;
