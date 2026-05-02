import {
  Moon, Sun, Share2, Menu,
  MousePointer2, Square, Circle, Diamond,
  MoveRight, Minus, PenLine, Type, Eraser, Hand,
  Undo2, Redo2,
} from 'lucide-react';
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
  { type: 'select',    label: 'Seçim',      shortcut: 'V', icon: <MousePointer2 className="h-[18px] w-[18px]" /> },
  { type: 'rectangle', label: 'Dikdörtgen', shortcut: 'R', icon: <Square        className="h-[18px] w-[18px]" /> },
  { type: 'ellipse',   label: 'Daire',      shortcut: 'O', icon: <Circle        className="h-[18px] w-[18px]" /> },
  { type: 'diamond',   label: 'Elmas',      shortcut: 'D', icon: <Diamond       className="h-[18px] w-[18px]" /> },
  { type: 'arrow',     label: 'Ok',         shortcut: 'A', icon: <MoveRight     className="h-[18px] w-[18px]" /> },
  { type: 'line',      label: 'Çizgi',      shortcut: 'L', icon: <Minus         className="h-[18px] w-[18px]" /> },
  { type: 'pen',       label: 'Kalem',      shortcut: 'P', icon: <PenLine       className="h-[18px] w-[18px]" /> },
  { type: 'text',      label: 'Metin',      shortcut: 'T', icon: <Type          className="h-[18px] w-[18px]" /> },
  { type: 'eraser',    label: 'Silgi',      shortcut: 'E', icon: <Eraser        className="h-[18px] w-[18px]" /> },
  { type: 'hand',      label: 'El',         shortcut: 'H', icon: <Hand          className="h-[18px] w-[18px]" /> },
];

interface TopToolbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

export function TopToolbar({ isDark, onToggleTheme }: TopToolbarProps) {
  const { shapes, setShapes, selectedIds, activeTool, setActiveTool } = useCanvasStore();
  const { undo, redo, clear: clearHistory, push, past, future } = useHistoryStore();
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

  const canUndo = past.length > 0;
  const canRedo = future.length > 0;

  return (
    <div className="fixed top-0 left-0 right-0 z-40 flex items-center h-12 pointer-events-none">

      {/* Left cluster: hamburger + logo */}
      <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-auto">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center justify-center w-9 h-9 rounded-lg bg-card border border-border shadow-sm hover:bg-muted transition-colors">
              <Menu className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-48">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>Yeni tahta</DropdownMenuItem>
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
            <DropdownMenuItem onClick={handleOpen}>Aç…</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSave}>Kaydet (.tahta)</DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportPNG}>PNG olarak dışa aktar</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSelectAll}>
              Tümünü seç
              <span className="ml-auto text-xs opacity-50">Ctrl+A</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleCut}>
              Kes
              <span className="ml-auto text-xs opacity-50">Ctrl+X</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleCopy}>
              Kopyala
              <span className="ml-auto text-xs opacity-50">Ctrl+C</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handlePaste}>
              Yapıştır
              <span className="ml-auto text-xs opacity-50">Ctrl+V</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <span
          className="text-xl font-bold select-none px-1"
          style={{ fontFamily: "'Caveat', cursive", color: 'hsl(var(--primary))' }}
        >
          Tahta
        </span>
      </div>

      {/* Center: tool pill */}
      <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 pointer-events-auto">
        <div className="flex items-center gap-0.5 bg-card border border-border rounded-xl shadow-md px-1.5 py-1.5">
          {TOOLS.map((tool, i) => {
            const isActive = activeTool === tool.type;
            const showSep = i === 0 || i === 7;
            return (
              <div key={tool.type} className="flex items-center">
                {i === 7 && <div className="w-px h-5 bg-border mx-1" />}
                <Tooltip>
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
                          : 'text-foreground/60 hover:bg-muted hover:text-foreground',
                      ].join(' ')}
                    >
                      {tool.icon}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs">
                    {tool.label}
                    <span className="ml-1.5 opacity-50">{tool.shortcut}</span>
                  </TooltipContent>
                </Tooltip>
              </div>
            );
          })}

          <div className="w-px h-5 bg-border mx-1" />

          {/* Undo / Redo */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => undo()}
                disabled={!canUndo}
                className="flex items-center justify-center w-8 h-8 rounded-lg transition-all text-foreground/60 hover:bg-muted hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Undo2 className="h-[18px] w-[18px]" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">Geri Al <span className="opacity-50">Ctrl+Z</span></TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => redo()}
                disabled={!canRedo}
                className="flex items-center justify-center w-8 h-8 rounded-lg transition-all text-foreground/60 hover:bg-muted hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Redo2 className="h-[18px] w-[18px]" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">Yeniden Yap <span className="opacity-50">Ctrl+Shift+Z</span></TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Right cluster: share + theme */}
      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-auto">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              <Share2 className="h-3.5 w-3.5" />
              Paylaş
            </button>
          </TooltipTrigger>
          <TooltipContent>Bağlantı paylaş (yakında)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onToggleTheme}
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-card border border-border shadow-sm hover:bg-muted transition-colors"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </TooltipTrigger>
          <TooltipContent>{isDark ? 'Açık Tema' : 'Koyu Tema'}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
