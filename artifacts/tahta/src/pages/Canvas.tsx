import { useState, useEffect } from 'react';
import { WhiteboardCanvas } from '@/components/canvas/WhiteboardCanvas';
import { TopToolbar } from '@/components/toolbar/TopToolbar';
import { ToolSidebar } from '@/components/toolbar/ToolSidebar';
import { PropertiesPanel } from '@/components/toolbar/PropertiesPanel';
import { ZoomControls } from '@/components/toolbar/ZoomControls';
import { WelcomeOverlay } from '@/components/WelcomeOverlay';
import { useCanvasStore } from '@/store/canvasStore';
import { loadFromStorage } from '@/lib/storage';

export function CanvasPage() {
  const [isDark, setIsDark] = useState(() => {
    return document.documentElement.classList.contains('dark');
  });
  const { setShapes } = useCanvasStore();

  // Restore from localStorage on mount
  useEffect(() => {
    const saved = loadFromStorage();
    if (saved && saved.length > 0) {
      setShapes(saved);
    }
  }, [setShapes]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('tahta_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('tahta_theme', 'light');
    }
  };

  return (
    <div className="w-screen h-screen overflow-hidden">
      <WhiteboardCanvas />
      <TopToolbar isDark={isDark} onToggleTheme={toggleTheme} />
      <ToolSidebar />
      <PropertiesPanel />
      <ZoomControls />
      <WelcomeOverlay />
    </div>
  );
}
