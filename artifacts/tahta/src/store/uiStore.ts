import { create } from 'zustand';

interface UiState {
  isPropertiesPanelOpen: boolean;
  isWelcomeOverlayOpen: boolean;
  setPropertiesPanelOpen: (open: boolean) => void;
  setWelcomeOverlayOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  isPropertiesPanelOpen: false,
  isWelcomeOverlayOpen: localStorage.getItem('tahta_welcomed') !== 'true',
  setPropertiesPanelOpen: (open) => set({ isPropertiesPanelOpen: open }),
  setWelcomeOverlayOpen: (open) => {
    if (!open) localStorage.setItem('tahta_welcomed', 'true');
    set({ isWelcomeOverlayOpen: open });
  },
}));
