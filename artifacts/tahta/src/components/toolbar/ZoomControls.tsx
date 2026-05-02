import { Minus, Plus, Maximize2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useCanvasStore } from '@/store/canvasStore';
import { getBoundingBox } from '@/lib/geometry';

export function ZoomControls() {
  const { viewport, setViewport, shapes } = useCanvasStore();

  const zoomIn = () => {
    const newZoom = Math.min(viewport.zoom * 1.2, 5);
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    setViewport({
      zoom: newZoom,
      x: cx - (cx - viewport.x) * (newZoom / viewport.zoom),
      y: cy - (cy - viewport.y) * (newZoom / viewport.zoom),
    });
  };

  const zoomOut = () => {
    const newZoom = Math.max(viewport.zoom / 1.2, 0.1);
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    setViewport({
      zoom: newZoom,
      x: cx - (cx - viewport.x) * (newZoom / viewport.zoom),
      y: cy - (cy - viewport.y) * (newZoom / viewport.zoom),
    });
  };

  const resetZoom = () => {
    setViewport({ zoom: 1, x: 0, y: 0 });
  };

  const fitToScreen = () => {
    if (shapes.length === 0) {
      resetZoom();
      return;
    }
    const padding = 60;
    const boxes = shapes.map(getBoundingBox);
    const minX = Math.min(...boxes.map((b) => b.x));
    const minY = Math.min(...boxes.map((b) => b.y));
    const maxX = Math.max(...boxes.map((b) => b.x + b.width));
    const maxY = Math.max(...boxes.map((b) => b.y + b.height));
    const contentW = maxX - minX;
    const contentH = maxY - minY;
    const scaleX = (window.innerWidth - padding * 2) / contentW;
    const scaleY = (window.innerHeight - padding * 2) / contentH;
    const zoom = Math.min(scaleX, scaleY, 5);
    const x = (window.innerWidth - contentW * zoom) / 2 - minX * zoom;
    const y = (window.innerHeight - contentH * zoom) / 2 - minY * zoom;
    setViewport({ zoom, x, y });
  };

  const zoomPercent = Math.round(viewport.zoom * 100);

  return (
    <div className="fixed bottom-4 right-4 z-40 flex items-center gap-1 bg-card border border-border rounded-xl shadow-md px-2 py-1.5">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            data-testid="button-zoom-out"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={zoomOut}
          >
            <Minus className="h-3.5 w-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Uzaklaştır</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            data-testid="button-zoom-reset"
            variant="ghost"
            className="h-7 px-2 text-xs font-medium min-w-[48px]"
            onClick={resetZoom}
          >
            {zoomPercent}%
          </Button>
        </TooltipTrigger>
        <TooltipContent>Sıfırla (100%)</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            data-testid="button-zoom-in"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={zoomIn}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Yakınlaştır</TooltipContent>
      </Tooltip>

      <div className="w-px h-4 bg-border mx-0.5" />

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            data-testid="button-zoom-fit"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={fitToScreen}
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Ekrana sığdır</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            data-testid="button-zoom-fullreset"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={resetZoom}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Görünümü sıfırla</TooltipContent>
      </Tooltip>
    </div>
  );
}
