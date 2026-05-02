import rough from 'roughjs';
import { Shape } from './shapes';
import { renderShape } from './renderer';
import { getBoundingBox } from './geometry';

export function exportAsJSON(shapes: Shape[]) {
  const data = JSON.stringify(shapes, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tahta.tahta';
  a.click();
  URL.revokeObjectURL(url);
}

export async function importFromJSON(): Promise<Shape[] | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.tahta,.json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) { resolve(null); return; }
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const shapes = JSON.parse(e.target?.result as string) as Shape[];
          resolve(shapes);
        } catch {
          resolve(null);
        }
      };
      reader.readAsText(file);
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export function exportAsPNG(shapes: Shape[]) {
  if (shapes.length === 0) return;

  const padding = 40;
  const boxes = shapes.map(getBoundingBox);
  const minX = Math.min(...boxes.map((b) => b.x)) - padding;
  const minY = Math.min(...boxes.map((b) => b.y)) - padding;
  const maxX = Math.max(...boxes.map((b) => b.x + b.width)) + padding;
  const maxY = Math.max(...boxes.map((b) => b.y + b.height)) + padding;
  const w = maxX - minX;
  const h = maxY - minY;

  const offscreen = document.createElement('canvas');
  offscreen.width = w;
  offscreen.height = h;
  const ctx = offscreen.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  ctx.translate(-minX, -minY);

  const rc = rough.canvas(offscreen);
  for (const shape of shapes) {
    renderShape(rc, ctx, shape);
  }

  offscreen.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tahta.png';
    a.click();
    URL.revokeObjectURL(url);
  });
}
