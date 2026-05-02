import { create } from 'zustand';
import { Shape, ToolType } from '../lib/shapes';

interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface CurrentStyle {
  strokeColor: string;
  fillColor: string;
  fillStyle: 'none' | 'hachure' | 'cross-hatch' | 'solid';
  strokeWidth: 1 | 2 | 4;
  strokeStyle: 'solid' | 'dashed' | 'dotted';
  roughness: 0 | 1 | 2;
  opacity: number;
}

export const DEFAULT_STYLE: CurrentStyle = {
  strokeColor: '#1a1a1a',
  fillColor: '#e5dbff',
  fillStyle: 'none',
  strokeWidth: 2,
  strokeStyle: 'solid',
  roughness: 1,
  opacity: 100,
};

interface CanvasState {
  shapes: Shape[];
  selectedIds: string[];
  activeTool: ToolType;
  viewport: Viewport;
  isSpaceHeld: boolean;
  currentStyle: CurrentStyle;

  addShape: (shape: Shape) => void;
  updateShape: (id: string, updates: Partial<Shape>) => void;
  deleteShapes: (ids: string[]) => void;
  setSelectedIds: (ids: string[]) => void;
  setActiveTool: (tool: ToolType) => void;
  setViewport: (viewport: Partial<Viewport>) => void;
  setSpaceHeld: (held: boolean) => void;
  setShapes: (shapes: Shape[]) => void;
  setCurrentStyle: (updates: Partial<CurrentStyle>) => void;
}

export const useCanvasStore = create<CanvasState>((set) => ({
  shapes: [],
  selectedIds: [],
  activeTool: 'pen',
  viewport: { x: 0, y: 0, zoom: 1 },
  isSpaceHeld: false,
  currentStyle: DEFAULT_STYLE,

  addShape: (shape) => set((state) => ({ shapes: [...state.shapes, shape] })),
  updateShape: (id, updates) => set((state) => ({
    shapes: state.shapes.map((s) => s.id === id ? { ...s, ...updates } as Shape : s)
  })),
  deleteShapes: (ids) => set((state) => ({
    shapes: state.shapes.filter((s) => !ids.includes(s.id)),
    selectedIds: state.selectedIds.filter((id) => !ids.includes(id))
  })),
  setSelectedIds: (ids) => set({ selectedIds: ids }),
  setActiveTool: (tool) => set({ activeTool: tool }),
  setViewport: (vp) => set((state) => ({ viewport: { ...state.viewport, ...vp } })),
  setSpaceHeld: (held) => set({ isSpaceHeld: held }),
  setShapes: (shapes) => set({ shapes }),
  setCurrentStyle: (updates) => set((state) => ({ currentStyle: { ...state.currentStyle, ...updates } })),
}));
