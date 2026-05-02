import { useCanvasStore } from '@/store/canvasStore';
import { useHistoryStore } from '@/store/historyStore';
import { Shape, TextShape } from '@/lib/shapes';
import { Slider } from '@/components/ui/slider';
import { AlignLeft, AlignCenter, AlignRight, Copy, Trash2, ImageDown, ArrowUp, ArrowDown, ArrowUpToLine, ArrowDownToLine } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { exportAsPNG } from '@/lib/export';

const STROKE_COLORS = ['#1a1a1a', '#e03131', '#1971c2', '#2f9e44', '#e67700', '#7048e8', '#ffffff'];
const FILL_COLORS = ['#ffd8a8', '#a5d8ff', '#b2f2bb', '#ffe3e3', '#e5dbff', '#fff3bf', '#1a1a1a', '#ffffff'];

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
        <clipPath id="hatch-clip">
          <rect x="3" y="3" width="22" height="16" rx="2" />
        </clipPath>
        <g clipPath="url(#hatch-clip)" stroke="currentColor" strokeWidth="1" opacity="0.6">
          <line x1="3" y1="10" x2="10" y2="3" />
          <line x1="7" y1="14" x2="14" y2="7" />
          <line x1="11" y1="18" x2="20" y2="9" />
          <line x1="16" y1="19" x2="25" y2="10" />
          <line x1="20" y1="19" x2="25" y2="14" />
        </g>
      </svg>
    ),
  },
  {
    value: 'cross-hatch',
    label: 'Çapraz',
    icon: (
      <svg width="28" height="22" viewBox="0 0 28 22" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="3" y="3" width="22" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <clipPath id="cross-clip">
          <rect x="3" y="3" width="22" height="16" rx="2" />
        </clipPath>
        <g clipPath="url(#cross-clip)" stroke="currentColor" strokeWidth="1" opacity="0.6">
          <line x1="3" y1="10" x2="10" y2="3" />
          <line x1="7" y1="14" x2="14" y2="7" />
          <line x1="11" y1="18" x2="20" y2="9" />
          <line x1="16" y1="19" x2="25" y2="10" />
          <line x1="20" y1="19" x2="25" y2="14" />
          <line x1="18" y1="3" x2="25" y2="10" />
          <line x1="11" y1="3" x2="25" y2="17" />
          <line x1="3" y1="5" x2="20" y2="19" />
          <line x1="3" y1="12" x2="13" y2="19" />
          <line x1="3" y1="17" x2="8" y2="19" />
        </g>
      </svg>
    ),
  },
  {
    value: 'solid',
    label: 'Düz',
    icon: (
      <svg width="28" height="22" viewBox="0 0 28 22" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="3" y="3" width="22" height="16" rx="2" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
] as const;

const STROKE_STYLE_OPTIONS = [
  { value: 'solid', label: 'Düz', icon: (
    <svg width="32" height="10" viewBox="0 0 32 10"><line x1="1" y1="5" x2="31" y2="5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
  )},
  { value: 'dashed', label: 'Kesik', icon: (
    <svg width="32" height="10" viewBox="0 0 32 10"><line x1="1" y1="5" x2="31" y2="5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="6 4" /></svg>
  )},
  { value: 'dotted', label: 'Noktalı', icon: (
    <svg width="32" height="10" viewBox="0 0 32 10"><line x1="1" y1="5" x2="31" y2="5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 5" /></svg>
  )},
] as const;

const STROKE_WIDTH_OPTIONS = [
  { value: 1, label: 'İnce', icon: (
    <svg width="32" height="14" viewBox="0 0 32 14"><line x1="2" y1="7" x2="30" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
  )},
  { value: 2, label: 'Orta', icon: (
    <svg width="32" height="14" viewBox="0 0 32 14"><line x1="2" y1="7" x2="30" y2="7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
  )},
  { value: 4, label: 'Kalın', icon: (
    <svg width="32" height="14" viewBox="0 0 32 14"><line x1="2" y1="7" x2="30" y2="7" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg>
  )},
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
        'flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg border text-xs font-medium transition-all',
        active
          ? 'border-primary bg-primary/10 text-primary'
          : 'border-border bg-muted/50 text-muted-foreground hover:border-muted-foreground hover:text-foreground hover:bg-muted',
      ].join(' ')}
    >
      {children}
      <span className="text-[9px] leading-none opacity-80">{label}</span>
    </button>
  );
}

interface TextToggleProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label: string;
}

function TextToggle({ active, onClick, children, label }: TextToggleProps) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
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
  const { shapes, selectedIds, updateShape, setShapes, deleteShapes, setSelectedIds } = useCanvasStore();
  const { push } = useHistoryStore();

  if (selectedIds.length === 0) return null;

  const selected = shapes.filter((s) => selectedIds.includes(s.id));
  const first = selected[0];
  const isText = first.type === 'text';
  const isRect = first.type === 'rectangle';
  const isPen = first.type === 'pen';
  const isLine = first.type === 'line' || first.type === 'arrow';
  const hasNoFill = isPen || isLine;

  function update<K extends keyof Shape>(key: K, value: Shape[K]) {
    push(shapes);
    selectedIds.forEach((id) => updateShape(id, { [key]: value } as Partial<Shape>));
  }

  function updateText<K extends keyof TextShape>(key: K, value: TextShape[K]) {
    push(shapes);
    selectedIds.forEach((id) => {
      const shape = shapes.find((s) => s.id === id);
      if (shape?.type === 'text') updateShape(id, { [key]: value } as Partial<Shape>);
    });
  }

  const handleDuplicate = () => {
    push(shapes);
    const dupes = selected.map((s) => ({ ...s, id: crypto.randomUUID(), x: s.x + 20, y: s.y + 20 }));
    const newShapes = [...shapes, ...dupes];
    setShapes(newShapes);
    setSelectedIds(dupes.map((s) => s.id));
  };

  const handleDelete = () => {
    push(shapes);
    deleteShapes(selectedIds);
  };

  const handleExportSelected = () => {
    exportAsPNG(selected);
  };

  const handleBringToFront = () => {
    push(shapes);
    const rest = shapes.filter((s) => !selectedIds.includes(s.id));
    setShapes([...rest, ...selected]);
  };

  const handleSendToBack = () => {
    push(shapes);
    const rest = shapes.filter((s) => !selectedIds.includes(s.id));
    setShapes([...selected, ...rest]);
  };

  const handleBringForward = () => {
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
                selected={first.strokeColor === color}
                onClick={() => update('strokeColor', color)}
                label={color}
              />
            ))}
            <input
              type="color"
              value={first.strokeColor}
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
                    selected={first.fillColor === color}
                    onClick={() => update('fillColor', color)}
                    label={color === 'transparent' ? 'Şeffaf' : color}
                  />
                ))}
                <input
                  type="color"
                  value={first.fillColor === 'transparent' ? '#ffffff' : first.fillColor}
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
                    active={first.fillStyle === value}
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
                active={first.strokeWidth === value}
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
                active={first.strokeStyle === value}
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
            <TextToggle active={first.roughness === 0} onClick={() => update('roughness', 0)} label="Düzgün">Düzgün</TextToggle>
            <TextToggle active={first.roughness === 1} onClick={() => update('roughness', 1)} label="Normal">Normal</TextToggle>
            <TextToggle active={first.roughness === 2} onClick={() => update('roughness', 2)} label="Çizgi">Çizgi</TextToggle>
          </div>
        </div>

        {/* Rectangle roundness */}
        {isRect && (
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
          <SectionLabel>Opaklık — {first.opacity}%</SectionLabel>
          <Slider
            min={10}
            max={100}
            step={5}
            value={[first.opacity]}
            onValueChange={([v]) => update('opacity', v)}
            data-testid="slider-opacity"
          />
        </div>

        {/* Text controls */}
        {isText && (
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
        <Divider />
        {/* Layers */}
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
        {/* Actions */}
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
      </div>
    </div>
  );
}
