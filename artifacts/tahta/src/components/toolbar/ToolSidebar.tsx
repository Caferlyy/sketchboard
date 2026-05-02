import { MousePointer2, Square, Circle, Diamond, MoveRight, Minus, PenLine, Type, Eraser, Hand } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useCanvasStore } from '@/store/canvasStore';
import { ToolType } from '@/lib/shapes';

const TOOLS: { type: ToolType; label: string; shortcut: string; icon: React.ReactNode }[] = [
  { type: 'select', label: 'Seçim', shortcut: 'V', icon: <MousePointer2 className="h-4 w-4" /> },
  { type: 'rectangle', label: 'Dikdörtgen', shortcut: 'R', icon: <Square className="h-4 w-4" /> },
  { type: 'ellipse', label: 'Daire', shortcut: 'O', icon: <Circle className="h-4 w-4" /> },
  { type: 'diamond', label: 'Elmas', shortcut: 'D', icon: <Diamond className="h-4 w-4" /> },
  { type: 'arrow', label: 'Ok', shortcut: 'A', icon: <MoveRight className="h-4 w-4" /> },
  { type: 'line', label: 'Çizgi', shortcut: 'L', icon: <Minus className="h-4 w-4" /> },
  { type: 'pen', label: 'Kalem', shortcut: 'P', icon: <PenLine className="h-4 w-4" /> },
  { type: 'text', label: 'Metin', shortcut: 'T', icon: <Type className="h-4 w-4" /> },
  { type: 'eraser', label: 'Silgi', shortcut: 'E', icon: <Eraser className="h-4 w-4" /> },
  { type: 'hand', label: 'El', shortcut: 'H', icon: <Hand className="h-4 w-4" /> },
];

export function ToolSidebar() {
  const { activeTool, setActiveTool } = useCanvasStore();

  return (
    <div className="fixed left-3 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-1 bg-card border border-border rounded-xl shadow-md p-1.5">
      {TOOLS.map((tool) => {
        const isActive = activeTool === tool.type;
        return (
          <Tooltip key={tool.type}>
            <TooltipTrigger asChild>
              <button
                data-testid={`button-tool-${tool.type}`}
                onClick={() => setActiveTool(tool.type)}
                className={[
                  'flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-100',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-foreground hover:bg-muted',
                ].join(' ')}
                aria-label={`${tool.label} (${tool.shortcut})`}
                aria-pressed={isActive}
              >
                {tool.icon}
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {tool.label} ({tool.shortcut})
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
