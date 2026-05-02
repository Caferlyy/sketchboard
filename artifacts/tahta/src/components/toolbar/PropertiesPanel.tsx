import { useCanvasStore, CurrentStyle } from '@/store/canvasStore';
import { useHistoryStore } from '@/store/historyStore';
import { Shape, TextShape } from '@/lib/shapes';
import { Slider } from '@/components/ui/slider';
import { AlignLeft, AlignCenter, AlignRight, Copy, Trash2, ImageDown, ArrowUp, ArrowDown, ArrowUpToLine, ArrowDownToLine } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { exportAsPNG } from '@/lib/export';

const STROKE_COLORS = ['#1a1a1a', '#e03131', '#1971c2', '#2f9e44', '#e67700', '#7048e8', '#ffffff'];
const FILL_COLORS = ['#ffd8a8', '#a5d8ff', '#b2f2bb', '#ffe3e3', '#e5dbff', '#fff3bf', '#1a1a1a', '#ffffff'];

const DRAWING_TOOLS = new Set(['rectangle', 'ellipse', 'diamond', 'arrow', 'line', 'pen', 'text']);

interface ColorSwatchProps {
  color: string;
  selected: boolean;
  onClick: () => void;
  label: string;
}

function ColorSwatch({ color, selected, onClick, label }: ColorSwatchProps) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={[
        'w-6 h-6 rounded-md border-2 transition-all flex items-center justify-center shrink-0',
        selected
          ? 'border-primary ring-2 ring-primary/30 scale-110'
          : 'border-border hover:border-muted-foreground hover:scale-105',
      ].join(' ')}
      style={{
        background:
          color === 'transparent'
            ? 'repeating-conic-gradient(#d0d0d0 0% 25%, #fff 0% 50%) 0 0 / 8px 8px'
            : color,
      }}
    />
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70 mb-1.5">
      {children}
    </div>
  );
}

function Divider() {
  return <div className="border-t border-border/60 -mx-3" />;
}

const FILL_STYLE_OPTIONS = [
  {
    value: 'none',
    label: 'Boş',
    icon: (
      <svg width="28" height="22" viewBox="0 0 28 22" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="3" y="3" width="22" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    value: 'hachure',
    label: 'Tarama',
    icon: (
      <svg width="28" height="22" viewBox="0 0 28 22" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="3" y="3" width="22" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <line x1="7" y1="3" x2="3" y2="7" stroke="currentColor" strokeWidth="1" />
        <line x1="12" y1="3" x2="3" y2="12" stroke="currentColor" strokeWidth="1" />
        <line x1="17" y1="3" x2="3" y2="17" stroke="currentColor" strokeWidth="1" />
        <line x1="22" y1="3" x2="8" y2="17" stroke="currentColor" strokeWidth="1" />
        <line x1="25" y1="5" x2="13" y2="17" stroke="currentColor" strokeWidth="1" />
        <line x1="25" y1="10" x2="18" y2="17" stroke="currentColor" strokeWidth="1" />
      </svg>
    ),
  },
  {
    value: 'cross-hatch',
    label: 'Çapraz',
    icon: (
      <svg width="28" height="22" viewBox="0 0 28 22" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="3" y="3" width="22" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <line x1="3" y1="7" x2="7" y2="3" stroke="currentColor" strokeWidth="1" />
        <line x1="3" y1="12" x2="12" y2="3" stroke="currentColor" strokeWidth="1" />
        <line x1="3" y1="17" x2="17" y2="3" stroke="currentColor" strokeWidth="1" />
        <line x1="8" y1="17" x2="22" y2="3" stroke="currentColor" strokeWidth="1" />
        <line x1="22" y1="17" x2="25" y2="14" stroke="currentColor" strokeWidth="1" />
        <line x1="7" y1="19" x2="3" y2="15" stroke="currentColor" strokeWidth="1" />
        <line x1="13" y1="19" x2="3" y2="9" stroke="currentColor" strokeWidth="1" />
        <line x1="19" y1="19" x2="3" y2="3" stroke="currentColor" strokeWidth="1" />
        <line x1="25" y1="19" x2="9" y2="3" stroke="currentColor" strokeWidth="1" />
        <line x1="25" y1="13" x2="15" y2="3" stroke="currentColor" strokeWidth="1" />
      </svg>
    ),
  },
  {
    value: 'solid',
    label: 'Düz',
    icon: (
      <svg width="28" height="22" viewBox="0 0 28 22" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="3" y="3" width="22" height="16" rx="2" fill="currentColor" />
      </svg>
    ),
  },
] as const;

const STROKE_WIDTH_OPTIONS = [
  {
    value: 1,
    label: 'İnce',
    icon: <svg width="20" height="14" viewBox="0 0 20 14"><line x1="2" y1="7" x2="18" y2="7" stroke="currentColor" strokeWidth="1.5" /></svg>,
  },
  {
    value: 2,
    label: 'Orta',
    icon: <svg width="20" height="14" viewBox="0 0 20 14"><line x1="2" y1="7" x2="18" y2="7" stroke="currentColor" strokeWidth="3" /></svg>,
  },
  {
    value: 4,
    label: 'Kalın',
    icon: <svg width="20" height="14" viewBox="0 0 20 14"><line x1="2" y1="7" x2="18" y2="7" stroke="currentColor" strokeWidth="5.5" /></svg>,
  },
] as const;

const STROKE_STYLE_OPTIONS = [
  {
    value: 'solid',
    label: 'Düz',
    icon: <svg width="22" height="10" viewBox="0 0 22 10"><line x1="2" y1="5" x2="20" y2="5" stroke="currentColor" strokeWidth="2" /></svg>,
  },
  {
    value: 'dashed',
    label: 'Kesik',
    icon: <svg width="22" height="10" viewBox="0 0 22 10"><line x1="2" y1="5" x2="20" y2="5" stroke="currentColor" strokeWidth="2" strokeDasharray="4 3" /></svg>,
  },
  {
    value: 'dotted',
    label: 'Noktalı',
    icon: <svg width="22" height="10" viewBox="0 0 22 10"><line x1="2" y1="5" x2="20" y2="5" stroke="currentColor" strokeWidth="2" strokeDasharray="1.5 3" strokeLinecap="round" /></svg>,
  },
] as const;

interface IconToggleProps {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}

function IconToggle({ active, onClick, label, children }: IconToggleProps) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={[
        'flex-1 flex items-center justify-center h-8 rounded-md border transition-all',
        active
          ? 'border-primary bg-primary/10 text-primary'
          : 'border-border bg-muted/50 text-muted-foreground hover:border-muted-foreground hover:text-foreground hover:bg-muted',
      ].join(' ')}
    >
      {children}
    </button>
  );
}

function TextToggle({ active, onClick, label, children }: IconToggleProps) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={[
        'flex-1 h-7 rounded-md text-xs font-medium transition-all border',
        active
          ? 'border-primary bg-primary/10 text-primary'
          : 'border-border bg-muted/50 text-muted-foreground hover:border-muted-foreground hover:text-foreground hover:bg-muted',
      ].join(' ')}
    >
      {children}
    </button>
  );
}

export function PropertiesPanel() {
  const { shapes, selectedIds, activeTool, updateShape, setShapes, deleteShapes, setSelectedIds, currentStyle, setCurrentStyle } = useCanvasStore();
  const { push } = useHistoryStore();

  const hasSelection = selectedIds.length > 0;
  const isDrawingTool = DRAWING_TOOLS.has(activeTool);

  // Show panel when shapes are selected OR when a drawing tool is active
  if (!hasSelection && !isDrawingTool) return null;

  const selected = shapes.filter((s) => selectedIds.includes(s.id));
  const first = hasSelection ? selected[0] : null;

  // The "effective" style to display — shape values if selected, currentStyle otherwise
  const style: CurrentStyle = first
    ? {
        strokeColor: first.strokeColor,
        fillColor: first.fillColor,
        fillStyle: first.fillStyle,
        strokeWidth: first.strokeWidth,
        strokeStyle: first.strokeStyle,
        roughness: first.roughness,
        opacity: first.opacity,
      }
    : currentStyle;

  const isText = first ? first.type === 'text' : activeTool === 'text';
  const isRect = first ? first.type === 'rectangle' : activeTool === 'rectangle';
  const isPen = first ? first.type === 'pen' : activeTool === 'pen';
  const isLine = first ? (first.type === 'line' || first.type === 'arrow') : (activeTool === 'line' || activeTool === 'arrow');
  const hasNoFill = isPen || isLine;

  function update<K extends keyof CurrentStyle>(key: K, value: CurrentStyle[K]) {
    // Always update currentStyle (used for future shapes)
    setCurrentStyle({ [key]: value } as Partial<CurrentStyle>);
    // If shapes are selected, also update them
    if (hasSelection) {
      push(shapes);
      selectedIds.forEach((id) => updateShape(id, { [key]: value } as Partial<Shape>));
    }
  }

  function updateText<K extends keyof TextShape>(key: K, value: TextShape[K]) {
    if (!hasSelection) return;
    push(shapes);
    selectedIds.forEach((id) => {
      const shape = shapes.find((s) => s.id === id);
      if (shape?.type === 'text') updateShape(id, { [key]: value } as Partial<Shape>);
    });
  }

  const handleDuplicate = () => {
    if (!hasSelection) return;
    push(shapes);
    const dupes = selected.map((s) => ({ ...s, id: crypto.randomUUID(), x: s.x + 20, y: s.y + 20 }));
    const newShapes = [...shapes, ...dupes];
    setShapes(newShapes);
    setSelectedIds(dupes.map((s) => s.id));
  };

  const handleDelete = () => {
    if (!hasSelection) return;
    push(shapes);
    deleteShapes(selectedIds);
  };

  const handleExportSelected = () => {
    if (!hasSelection) return;
    exportAsPNG(selected);
  };

  const handleBringToFront = () => {
    if (!hasSelection) return;
    push(shapes);
    const rest = shapes.filter((s) => !selectedIds.includes(s.id));
    setShapes([...rest, ...selected]);
  };

  const handleSendToBack = () => {
    if (!hasSelection) return;
    push(shapes);
    const rest = shapes.filter((s) => !selectedIds.includes(s.id));
    setShapes([...selected, ...rest]);
  };

  const handleBringForward = () => {
    if (!hasSelection) return;
    push(shapes);
    const newShapes = [...shapes];
    const indices = selectedIds.map((id) => newShapes.findIndex((s) => s.id === id)).sort((a, b) => b - a);
    for (const idx of indices) {
      if (idx < newShapes.length - 1) {
        [newShapes[idx], newShapes[idx + 1]] = [newShapes[idx + 1], newShapes[idx]];
      }
    }
    setShapes(newShapes);
  };

  const handleSendBackward = () => {
    if (!hasSelection) return;
    push(shapes);
    const newShapes = [...shapes];
    const indices = selectedIds.map((id) => newShapes.findIndex((s) => s.id === id)).sort((a, b) => a - b);
    for (const idx of indices) {
      if (idx > 0) {
        [newShapes[idx], newShapes[idx - 1]] = [newShapes[idx - 1], newShapes[idx]];
      }
    }
    setShapes(newShapes);
  };

  return (
    <div className="fixed left-3 top-14 z-40 w-56 bg-card border border-border rounded-xl shadow-lg flex flex-col overflow-hidden max-h-[calc(100vh-72px)]">
      <div className="overflow-y-auto flex flex-col gap-0">

        {/* Stroke Color */}
        <div className="p-3">
          <SectionLabel>Kontur Rengi</SectionLabel>
          <div className="flex flex-wrap gap-1.5 items-center">
            {STROKE_COLORS.map((color) => (
              <ColorSwatch
                key={color}
                color={color}
                selected={style.strokeColor === color}
                onClick={() => update('strokeColor', color)}
                label={color}
              />
            ))}
            <input
              type="color"
              value={style.strokeColor}
              onChange={(e) => update('strokeColor', e.target.value)}
              className="w-6 h-6 rounded-md border border-border cursor-pointer bg-transparent p-0"
              title="Özel renk"
            />
          </div>
        </div>

        {!hasNoFill && (
          <>
            <Divider />
            {/* Fill Color */}
            <div className="p-3">
              <SectionLabel>Dolgu Rengi</SectionLabel>
              <div className="flex flex-wrap gap-1.5 items-center">
                {FILL_COLORS.map((color) => (
                  <ColorSwatch
                    key={color}
                    color={color}
                    selected={style.fillColor === color}
                    onClick={() => update('fillColor', color)}
                    label={color === 'transparent' ? 'Şeffaf' : color}
                  />
                ))}
                <input
                  type="color"
                  value={style.fillColor === 'transparent' ? '#ffffff' : style.fillColor}
                  onChange={(e) => update('fillColor', e.target.value)}
                  className="w-6 h-6 rounded-md border border-border cursor-pointer bg-transparent p-0"
                  title="Özel renk"
                />
              </div>
            </div>

            <Divider />
            {/* Fill Style */}
            <div className="p-3">
              <SectionLabel>Dolgu Stili</SectionLabel>
              <div className="flex gap-1">
                {FILL_STYLE_OPTIONS.map(({ value, label, icon }) => (
                  <IconToggle
                    key={value}
                    active={style.fillStyle === value}
                    onClick={() => update('fillStyle', value)}
                    label={label}
                  >
                    {icon}
                  </IconToggle>
                ))}
              </div>
            </div>
          </>
        )}

        <Divider />
        {/* Stroke Width */}
        <div className="p-3">
          <SectionLabel>Çizgi Kalınlığı</SectionLabel>
          <div className="flex gap-1">
            {STROKE_WIDTH_OPTIONS.map(({ value, label, icon }) => (
              <IconToggle
                key={value}
                active={style.strokeWidth === value}
                onClick={() => update('strokeWidth', value)}
                label={label}
              >
                {icon}
              </IconToggle>
            ))}
          </div>
        </div>

        <Divider />
        {/* Stroke Style */}
        <div className="p-3">
          <SectionLabel>Çizgi Stili</SectionLabel>
          <div className="flex gap-1">
            {STROKE_STYLE_OPTIONS.map(({ value, label, icon }) => (
              <IconToggle
                key={value}
                active={style.strokeStyle === value}
                onClick={() => update('strokeStyle', value)}
                label={label}
              >
                {icon}
              </IconToggle>
            ))}
          </div>
        </div>

        <Divider />
        {/* Roughness */}
        <div className="p-3">
          <SectionLabel>Pürüzlülük</SectionLabel>
          <div className="flex gap-1">
            <TextToggle active={style.roughness === 0} onClick={() => update('roughness', 0)} label="Düzgün">Düzgün</TextToggle>
            <TextToggle active={style.roughness === 1} onClick={() => update('roughness', 1)} label="Normal">Normal</TextToggle>
            <TextToggle active={style.roughness === 2} onClick={() => update('roughness', 2)} label="Çizgi">Çizgi</TextToggle>
          </div>
        </div>

        {/* Rectangle roundness */}
        {isRect && first && (
          <>
            <Divider />
            <div className="p-3">
              <SectionLabel>Kenarlar</SectionLabel>
              <div className="flex gap-1">
                <TextToggle active={(first as any).roundness === 'sharp'} onClick={() => update('roundness' as any, 'sharp')} label="Keskin">Keskin</TextToggle>
                <TextToggle active={(first as any).roundness === 'round'} onClick={() => update('roundness' as any, 'round')} label="Yuvarlak">Yuvarlak</TextToggle>
              </div>
            </div>
          </>
        )}

        <Divider />
        {/* Opacity */}
        <div className="p-3">
          <SectionLabel>Opaklık — {style.opacity}%</SectionLabel>
          <Slider
            min={10}
            max={100}
            step={5}
            value={[style.opacity]}
            onValueChange={([v]) => update('opacity', v as CurrentStyle['opacity'])}
            data-testid="slider-opacity"
          />
        </div>

        {/* Text controls — only when text shape is selected */}
        {isText && first && (
          <>
            <Divider />
            <div className="p-3 flex flex-col gap-3">
              <div>
                <SectionLabel>Yazı Tipi</SectionLabel>
                <div className="flex gap-1">
                  <TextToggle active={(first as TextShape).fontFamily === 'hand'} onClick={() => updateText('fontFamily', 'hand')} label="El yazısı">El</TextToggle>
                  <TextToggle active={(first as TextShape).fontFamily === 'normal'} onClick={() => updateText('fontFamily', 'normal')} label="Normal">Aa</TextToggle>
                  <TextToggle active={(first as TextShape).fontFamily === 'code'} onClick={() => updateText('fontFamily', 'code')} label="Kod">{'</>'}</TextToggle>
                </div>
              </div>

              <div>
                <SectionLabel>Boyut</SectionLabel>
                <div className="flex gap-1">
                  {(['S', 'M', 'L', 'XL'] as const).map((s) => (
                    <TextToggle key={s} active={(first as TextShape).fontSize === s} onClick={() => updateText('fontSize', s)} label={s}>{s}</TextToggle>
                  ))}
                </div>
              </div>

              <div>
                <SectionLabel>Hizalama</SectionLabel>
                <div className="flex gap-1">
                  <TextToggle active={(first as TextShape).textAlign === 'left'} onClick={() => updateText('textAlign', 'left')} label="Sol">
                    <AlignLeft className="h-3.5 w-3.5 mx-auto" />
                  </TextToggle>
                  <TextToggle active={(first as TextShape).textAlign === 'center'} onClick={() => updateText('textAlign', 'center')} label="Orta">
                    <AlignCenter className="h-3.5 w-3.5 mx-auto" />
                  </TextToggle>
                  <TextToggle active={(first as TextShape).textAlign === 'right'} onClick={() => updateText('textAlign', 'right')} label="Sağ">
                    <AlignRight className="h-3.5 w-3.5 mx-auto" />
                  </TextToggle>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Layers + Actions — only when shapes are selected */}
        {hasSelection && (
          <>
            <Divider />
            <div className="p-3">
              <SectionLabel>Katmanlar</SectionLabel>
              <div className="flex gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button onClick={handleSendToBack} className="flex-1 flex items-center justify-center h-7 rounded-md border border-border bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground transition-all">
                      <ArrowDownToLine className="h-3.5 w-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>En Alta Gönder</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button onClick={handleSendBackward} className="flex-1 flex items-center justify-center h-7 rounded-md border border-border bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground transition-all">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Bir Aşağıya Gönder</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button onClick={handleBringForward} className="flex-1 flex items-center justify-center h-7 rounded-md border border-border bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground transition-all">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Bir Yukarıya Getir</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button onClick={handleBringToFront} className="flex-1 flex items-center justify-center h-7 rounded-md border border-border bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground transition-all">
                      <ArrowUpToLine className="h-3.5 w-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>En Öne Getir</TooltipContent>
                </Tooltip>
              </div>
            </div>

            <Divider />
            <div className="p-3">
              <SectionLabel>Eylemler</SectionLabel>
              <div className="flex flex-col gap-1.5">
                <button
                  onClick={handleExportSelected}
                  className="flex items-center gap-2 w-full h-8 px-3 rounded-lg border border-border bg-muted/50 text-sm text-foreground hover:bg-muted transition-all"
                >
                  <ImageDown className="h-3.5 w-3.5 shrink-0" />
                  Seçimi PNG Olarak Dışa Aktar
                </button>
                <div className="flex gap-1">
                  <button
                    onClick={handleDuplicate}
                    className="flex-1 flex items-center justify-center gap-1.5 h-7 rounded-lg border border-border bg-muted/50 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Çoğalt
                  </button>
                  <button
                    onClick={handleDelete}
                    className="flex-1 flex items-center justify-center gap-1.5 h-7 rounded-lg border border-red-200 bg-red-50 text-xs text-red-600 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950 transition-all"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Sil
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
