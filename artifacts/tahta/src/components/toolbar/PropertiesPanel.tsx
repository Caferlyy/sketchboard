import { useCanvasStore } from '@/store/canvasStore';
import { useHistoryStore } from '@/store/historyStore';
import { Shape, TextShape } from '@/lib/shapes';
import { Slider } from '@/components/ui/slider';
import { AlignLeft, AlignCenter, AlignRight } from 'lucide-react';

const STROKE_COLORS = ['#1a1a1a', '#e03131', '#1971c2', '#2f9e44', '#e67700', '#7048e8', '#ffffff'];
const FILL_COLORS = ['transparent', '#1a1a1a', '#e03131', '#1971c2', '#2f9e44', '#e67700', '#7048e8', '#ffffff'];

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
        'w-6 h-6 rounded-md border-2 transition-all flex items-center justify-center',
        selected ? 'border-primary ring-2 ring-primary/30 scale-110' : 'border-border hover:border-muted-foreground',
      ].join(' ')}
      style={{
        background: color === 'transparent'
          ? 'repeating-conic-gradient(#d0d0d0 0% 25%, #fff 0% 50%) 0 0 / 8px 8px'
          : color,
      }}
    />
  );
}

interface ToggleButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label: string;
}

function ToggleButton({ active, onClick, children, label }: ToggleButtonProps) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={[
        'flex-1 h-7 rounded-md text-xs font-medium transition-all',
        active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground',
      ].join(' ')}
    >
      {children}
    </button>
  );
}

export function PropertiesPanel() {
  const { shapes, selectedIds, updateShape } = useCanvasStore();
  const { push } = useHistoryStore();

  if (selectedIds.length === 0) return null;

  const selected = shapes.filter((s) => selectedIds.includes(s.id));
  const first = selected[0];
  const isText = first.type === 'text';
  const isRect = first.type === 'rectangle';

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

  return (
    <div className="fixed left-16 top-16 z-40 w-52 bg-card border border-border rounded-xl shadow-md p-3 flex flex-col gap-3 max-h-[calc(100vh-120px)] overflow-y-auto">
      {/* Stroke Color */}
      <div>
        <div className="text-xs font-medium text-muted-foreground mb-1.5">Kontur Rengi</div>
        <div className="flex flex-wrap gap-1.5">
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
            className="w-6 h-6 rounded-md border border-border cursor-pointer"
            title="Özel renk"
          />
        </div>
      </div>

      {/* Fill Color */}
      <div>
        <div className="text-xs font-medium text-muted-foreground mb-1.5">Dolgu Rengi</div>
        <div className="flex flex-wrap gap-1.5">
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
            className="w-6 h-6 rounded-md border border-border cursor-pointer"
            title="Özel renk"
          />
        </div>
      </div>

      {/* Fill Style */}
      <div>
        <div className="text-xs font-medium text-muted-foreground mb-1.5">Dolgu Stili</div>
        <div className="flex gap-1">
          <ToggleButton active={first.fillStyle === 'hachure'} onClick={() => update('fillStyle', 'hachure')} label="Tarama">Tarama</ToggleButton>
          <ToggleButton active={first.fillStyle === 'cross-hatch'} onClick={() => update('fillStyle', 'cross-hatch')} label="Çapraz">Çapraz</ToggleButton>
          <ToggleButton active={first.fillStyle === 'solid'} onClick={() => update('fillStyle', 'solid')} label="Düz">Düz</ToggleButton>
        </div>
      </div>

      {/* Stroke Width */}
      <div>
        <div className="text-xs font-medium text-muted-foreground mb-1.5">Çizgi Kalınlığı</div>
        <div className="flex gap-1">
          <ToggleButton active={first.strokeWidth === 1} onClick={() => update('strokeWidth', 1)} label="İnce">İnce</ToggleButton>
          <ToggleButton active={first.strokeWidth === 2} onClick={() => update('strokeWidth', 2)} label="Orta">Orta</ToggleButton>
          <ToggleButton active={first.strokeWidth === 4} onClick={() => update('strokeWidth', 4)} label="Kalın">Kalın</ToggleButton>
        </div>
      </div>

      {/* Stroke Style */}
      <div>
        <div className="text-xs font-medium text-muted-foreground mb-1.5">Çizgi Stili</div>
        <div className="flex gap-1">
          <ToggleButton active={first.strokeStyle === 'solid'} onClick={() => update('strokeStyle', 'solid')} label="Düz">—</ToggleButton>
          <ToggleButton active={first.strokeStyle === 'dashed'} onClick={() => update('strokeStyle', 'dashed')} label="Kesik">- -</ToggleButton>
          <ToggleButton active={first.strokeStyle === 'dotted'} onClick={() => update('strokeStyle', 'dotted')} label="Noktalı">···</ToggleButton>
        </div>
      </div>

      {/* Roughness */}
      <div>
        <div className="text-xs font-medium text-muted-foreground mb-1.5">Pürüzlülük</div>
        <div className="flex gap-1">
          <ToggleButton active={first.roughness === 0} onClick={() => update('roughness', 0)} label="Düzgün">Düzgün</ToggleButton>
          <ToggleButton active={first.roughness === 1} onClick={() => update('roughness', 1)} label="Normal">Normal</ToggleButton>
          <ToggleButton active={first.roughness === 2} onClick={() => update('roughness', 2)} label="Çizgi">Çizgi</ToggleButton>
        </div>
      </div>

      {/* Rectangle roundness */}
      {isRect && (
        <div>
          <div className="text-xs font-medium text-muted-foreground mb-1.5">Kenarlar</div>
          <div className="flex gap-1">
            <ToggleButton
              active={(first as any).roundness === 'sharp'}
              onClick={() => update('roundness' as any, 'sharp')}
              label="Keskin"
            >
              Keskin
            </ToggleButton>
            <ToggleButton
              active={(first as any).roundness === 'round'}
              onClick={() => update('roundness' as any, 'round')}
              label="Yuvarlak"
            >
              Yuvarlak
            </ToggleButton>
          </div>
        </div>
      )}

      {/* Opacity */}
      <div>
        <div className="text-xs font-medium text-muted-foreground mb-1.5">
          Opaklık — {first.opacity}%
        </div>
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
          <div>
            <div className="text-xs font-medium text-muted-foreground mb-1.5">Yazı Tipi</div>
            <div className="flex gap-1">
              <ToggleButton active={(first as TextShape).fontFamily === 'hand'} onClick={() => updateText('fontFamily', 'hand')} label="El yazısı">El</ToggleButton>
              <ToggleButton active={(first as TextShape).fontFamily === 'normal'} onClick={() => updateText('fontFamily', 'normal')} label="Normal">Aa</ToggleButton>
              <ToggleButton active={(first as TextShape).fontFamily === 'code'} onClick={() => updateText('fontFamily', 'code')} label="Kod">{'</>'}</ToggleButton>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-muted-foreground mb-1.5">Boyut</div>
            <div className="flex gap-1">
              {(['S', 'M', 'L', 'XL'] as const).map((s) => (
                <ToggleButton key={s} active={(first as TextShape).fontSize === s} onClick={() => updateText('fontSize', s)} label={s}>{s}</ToggleButton>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-muted-foreground mb-1.5">Hizalama</div>
            <div className="flex gap-1">
              <ToggleButton active={(first as TextShape).textAlign === 'left'} onClick={() => updateText('textAlign', 'left')} label="Sol">
                <AlignLeft className="h-3.5 w-3.5 mx-auto" />
              </ToggleButton>
              <ToggleButton active={(first as TextShape).textAlign === 'center'} onClick={() => updateText('textAlign', 'center')} label="Orta">
                <AlignCenter className="h-3.5 w-3.5 mx-auto" />
              </ToggleButton>
              <ToggleButton active={(first as TextShape).textAlign === 'right'} onClick={() => updateText('textAlign', 'right')} label="Sağ">
                <AlignRight className="h-3.5 w-3.5 mx-auto" />
              </ToggleButton>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
