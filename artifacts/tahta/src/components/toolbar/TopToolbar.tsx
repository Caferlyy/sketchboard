import { Moon, Sun, Share2 } from 'lucide-react';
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
import { useUiStore } from '@/store/uiStore';
import { useToast } from '@/hooks/use-toast';
import { exportAsJSON, importFromJSON, exportAsPNG } from '@/lib/export';
import { clearStorage } from '@/lib/storage';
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

interface TopToolbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

export function TopToolbar({ isDark, onToggleTheme }: TopToolbarProps) {
  const { shapes, setShapes, selectedIds } = useCanvasStore();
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
    const { setSelectedIds } = useCanvasStore.getState();
    setSelectedIds(shapes.map((s) => s.id));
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
      const pasted = copied.map((s) => ({
        ...s,
        id: crypto.randomUUID(),
        x: s.x + 20,
        y: s.y + 20,
      }));
      setShapes([...shapes, ...pasted]);
    } catch { /* ignore */ }
  };

  const handleCut = () => {
    handleCopy();
    push(shapes);
    useCanvasStore.getState().deleteShapes(selectedIds);
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-40 flex items-center gap-2 bg-card/80 backdrop-blur-md border-b border-border px-4 h-12">
      {/* Logo */}
      <span
        className="text-2xl font-bold mr-2 select-none"
        style={{ fontFamily: "'Caveat', cursive", color: 'hsl(var(--primary))' }}
      >
        Tahta
      </span>

      {/* File Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-sm" data-testid="button-menu-file">
            Dosya
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <DropdownMenuItem onSelect={(e) => e.preventDefault()} data-testid="menu-new">
                Yeni
              </DropdownMenuItem>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Yeni Tahta</AlertDialogTitle>
                <AlertDialogDescription>
                  Mevcut çalışmanız silinecek. Emin misiniz?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>İptal</AlertDialogCancel>
                <AlertDialogAction onClick={handleNew}>Evet, temizle</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <DropdownMenuItem onClick={handleOpen} data-testid="menu-open">Aç</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleSave} data-testid="menu-save">Kaydet (.tahta)</DropdownMenuItem>
          <DropdownMenuItem onClick={handleExportPNG} data-testid="menu-export-png">PNG Olarak Dışa Aktar</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Edit Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-sm" data-testid="button-menu-edit">
            Düzenle
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onClick={handleUndo} data-testid="menu-undo">
            Geri Al
            <span className="ml-auto text-xs text-muted-foreground">Ctrl+Z</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleRedo} data-testid="menu-redo">
            Yinele
            <span className="ml-auto text-xs text-muted-foreground">Ctrl+Shift+Z</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleCut} data-testid="menu-cut">
            Kes
            <span className="ml-auto text-xs text-muted-foreground">Ctrl+X</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleCopy} data-testid="menu-copy">
            Kopyala
            <span className="ml-auto text-xs text-muted-foreground">Ctrl+C</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handlePaste} data-testid="menu-paste">
            Yapıştır
            <span className="ml-auto text-xs text-muted-foreground">Ctrl+V</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleSelectAll} data-testid="menu-select-all">
            Tümünü Seç
            <span className="ml-auto text-xs text-muted-foreground">Ctrl+A</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Share */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-7 gap-1.5"
            onClick={handleShare}
            data-testid="button-share"
          >
            <Share2 className="h-3.5 w-3.5" />
            Paylaş
          </Button>
        </TooltipTrigger>
        <TooltipContent>Bağlantı paylaş (yakında)</TooltipContent>
      </Tooltip>

      {/* Theme Toggle */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onToggleTheme}
            data-testid="button-theme-toggle"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{isDark ? 'Açık Tema' : 'Koyu Tema'}</TooltipContent>
      </Tooltip>
    </div>
  );
}
