import { create } from 'zustand';
import { Shape } from '../lib/shapes';
import { useCanvasStore } from './canvasStore';

interface HistoryState {
  past: Shape[][];
  future: Shape[][];
  push: (shapes: Shape[]) => void;
  undo: () => void;
  redo: () => void;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  past: [],
  future: [],
  push: (shapes) => set((state) => ({
    past: [...state.past, shapes],
    future: [],
  })),
  undo: () => {
    const { past, future } = get();
    if (past.length === 0) return;
    
    const previous = past[past.length - 1];
    const newPast = past.slice(0, past.length - 1);
    const currentShapes = useCanvasStore.getState().shapes;
    
    set({
      past: newPast,
      future: [currentShapes, ...future],
    });
    
    useCanvasStore.getState().setShapes(previous);
  },
  redo: () => {
    const { past, future } = get();
    if (future.length === 0) return;
    
    const next = future[0];
    const newFuture = future.slice(1);
    const currentShapes = useCanvasStore.getState().shapes;
    
    set({
      past: [...past, currentShapes],
      future: newFuture,
    });
    
    useCanvasStore.getState().setShapes(next);
  },
  clear: () => set({ past: [], future: [] }),
}));
