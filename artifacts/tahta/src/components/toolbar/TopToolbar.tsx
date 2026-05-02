import { Moon, Sun, Share2, MousePointer2, Square, Circle, Diamond, MoveRight, Minus, PenLine, Type, Eraser, Hand } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useCanvasStore } from '@/store/canvasStore';
import { useHistoryStore } from '@/store/historyStore';
import { useToast } from '@/hooks/use-toast';
import { exportAsJSON, importFromJSON, exportAsPNG } from '@/lib/export';
import { clearStorage } from '@/lib/storage';
import { ToolType } from '@/lib/shapes';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const TOOLS: { type: ToolType; label: string; shortcut: string; icon: React.ReactNode }[] = [
  { type: 'select',    label: 'Seçim',      shortcut: 'V', icon: <MousePointer2 className="h-4 w-4" /> },
  { type: 'rectangle', label: 'Dikdörtgen', shortcut: 'R', icon: <Square        className="h-4 w-4" /> },
  { type: 'ellipse',   label: 'Daire',      shortcut: 'O', icon: <Circle        className="h-4 w-4" /> },
  { type: 'diamond',   label: 'Elmas',      shortcut: 'D', icon: <Diamond       className="h-4 w-4" /> },
  { type: 'arrow',     label: 'Ok',         shortcut: 'A', icon: <MoveRight     className="h-4 w-4" /> },
  { type: 'line',      label: 'Çizgi',      shortcut: 'L', icon: <Minus         className="h-4 w-4" /> },
  { type: 'pen',       label: 'Kalem',      shortcut: 'P', icon: <PenLine       className="h-4 w-4" /> },
  { type: 'text',      label: 'Metin',      shortcut: 'T', icon: <Type          className="h-4 w-4" /> },
  { type: 'eraser',    label: 'Silgi',      shortcut: 'E', icon: <Eraser        className="h-4 w-4" /> },
  { type: 'hand',      label: 'El',         shortcut: 'H', icon: <Hand          className="h-4 w-4" /> },
];

interface TopToolbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

export function TopToolbar({ isDark, onToggleTheme }: TopToolbarProps) {
  const { shapes, setShapes, selectedIds, activeTool, setActiveTool } = useCanvasStore();
  const { undo, redo, clear: clearHistory, push } = useHistoryStore();
  const { toast } = useToast();

  const handleNew = () => {
    push(shapes);
    setShapes([]);
    clearStorage();
    clearHistory();
  };

  const handleSave = () => {
    exportAsJSON(shapes);
    toast({ title: 'Kaydedildi', description: 'Tahta dosyası indirildi.' });
  };

  const handleOpen = async () => {
    const imported = await importFromJSON();
    if (imported) {
      push(shapes);
      setShapes(imported);
      toast({ title: 'Açıldı', description: `${imported.length} nesne yüklendi.` });
    }
  };

  const handleExportPNG = () => {
    exportAsPNG(shapes);
    toast({ title: 'Dışa Aktarıldı', description: 'PNG dosyası indirildi.' });
  };

  const handleUndo = () => undo();
  const handleRedo = () => redo();

  const handleSelectAll = () => {
    useCanvasStore.getState().setSelectedIds(shapes.map((s) => s.id));
  };

  const handleShare = () => {
    toast({ title: 'Yakında!', description: 'Paylaşma özelliği çok yakında geliyor.' });
  };

  const handleCopy = () => {
    const selected = shapes.filter((s) => selectedIds.includes(s.id));
    if (selected.length === 0) return;
    try {
      localStorage.setItem('tahta_clipboard', JSON.stringify(selected));
      toast({ title: 'Kopyalandı', description: `${selected.length} nesne kopyalandı.` });
    } catch { /* ignore */ }
  };

  const handlePaste = () => {
    try {
      const raw = localStorage.getItem('tahta_clipboard');
      if (!raw) return;
      const copied = JSON.parse(raw) as typeof shapes;
      push(shapes);
      const pasted = copied.map((s) => ({ ...s, id: crypto.randomUUID(), x: s.x + 20, y: s.y + 20 }));
      setShapes([...shapes, ...pasted]);
    } catch { /* ignore */ }
  };

  const handleCut = () => {
    handleCopy();
    push(shapes);
    useCanvasStore.getState().deleteShapes(selectedIds);
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-40 flex items-center bg-card/90 backdrop-blur-md border-b border-border px-3 h-12">

      {/* Left: Logo + File/Edit menus */}
      <div className="flex items-center gap-1 shrink-0">
        <span
          className="text-2xl font-bold mr-1 select-none"
          style={{ fontFamily: "'Caveat', cursive", color: 'hsl(var(--primary))' }}
        >
          Tahta
        </span>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-7 px-2 text-sm">Dosya</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>Yeni</DropdownMenuItem>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Yeni Tahta</AlertDialogTitle>
                  <AlertDialogDescription>Mevcut çalışmanız silinecek. Emin misiniz?</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>İptal</AlertDialogCancel>
                  <AlertDialogAction onClick={handleNew}>Evet, temizle</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <DropdownMenuItem onClick={handleOpen}>Aç</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSave}>Kaydet (.tahta)</DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportPNG}>PNG Olarak Dışa Aktar</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-7 px-2 text-sm">Düzenle</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={handleUndo}>
              Geri Al <span className="ml-auto text-xs text-muted-foreground pl-4">Ctrl+Z</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleRedo}>
              Yinele <span className="ml-auto text-xs text-muted-foreground pl-4">Ctrl+Shift+Z</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleCut}>
              Kes <span className="ml-auto text-xs text-muted-foreground pl-4">Ctrl+X</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleCopy}>
              Kopyala <span className="ml-auto text-xs text-muted-foreground pl-4">Ctrl+C</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handlePaste}>
              Yapıştır <span className="ml-auto text-xs text-muted-foreground pl-4">Ctrl+V</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSelectAll}>
              Tümünü Seç <span className="ml-auto text-xs text-muted-foreground pl-4">Ctrl+A</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Center: Tool buttons */}
      <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-0.5 bg-muted/60 border border-border rounded-xl px-1.5 py-1">
        {TOOLS.map((tool) => {
          const isActive = activeTool === tool.type;
          return (
            <Tooltip key={tool.type}>
              <TooltipTrigger asChild>
                <button
                  data-testid={`button-tool-${tool.type}`}
                  onClick={() => setActiveTool(tool.type)}
                  aria-label={`${tool.label} (${tool.shortcut})`}
                  aria-pressed={isActive}
                  className={[
                    'flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-100',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-foreground/70 hover:bg-background hover:text-foreground',
                  ].join(' ')}
                >
                  {tool.icon}
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {tool.label} <span className="opacity-60 text-xs">({tool.shortcut})</span>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>

      {/* Right: Share + Theme */}
      <div className="flex items-center gap-1 ml-auto shrink-0">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm" className="h-7 gap-1.5" onClick={handleShare}>
              <Share2 className="h-3.5 w-3.5" />
              Paylaş
            </Button>
          </TooltipTrigger>
          <TooltipContent>Bağlantı paylaş (yakında)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onToggleTheme}>
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{isDark ? 'Açık Tema' : 'Koyu Tema'}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
