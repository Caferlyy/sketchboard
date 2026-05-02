import { useEffect } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/toaster';
import { CanvasPage } from '@/pages/Canvas';

function App() {
  // Restore theme on load
  useEffect(() => {
    const saved = localStorage.getItem('tahta_theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    }
  }, []);

  return (
    <TooltipProvider delayDuration={500}>
      <CanvasPage />
      <Toaster />
    </TooltipProvider>
  );
}

export default App;
