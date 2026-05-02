import { Shape, LineShape, PenShape } from './shapes';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export function getBoundingBox(shape: Shape): BoundingBox {
  switch (shape.type) {
    case 'rectangle':
    case 'ellipse':
    case 'diamond':
    case 'text':
      return {
        x: Math.min(shape.x, shape.x + (shape as any).width),
        y: Math.min(shape.y, shape.y + (shape as any).height),
        width: Math.abs((shape as any).width),
        height: Math.abs((shape as any).height),
      };
    case 'line':
    case 'arrow': {
      const s = shape as LineShape;
      const xs = s.points.map((p) => p[0] + s.x);
      const ys = s.points.map((p) => p[1] + s.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      return {
        x: minX,
        y: minY,
        width: Math.max(...xs) - minX,
        height: Math.max(...ys) - minY,
      };
    }
    case 'pen': {
      const s = shape as PenShape;
      if (s.points.length === 0) return { x: s.x, y: s.y, width: 0, height: 0 };
      const xs = s.points.map((p) => p[0] + s.x);
      const ys = s.points.map((p) => p[1] + s.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      return {
        x: minX,
        y: minY,
        width: Math.max(...xs) - minX,
        height: Math.max(...ys) - minY,
      };
    }
  }
}

export function isPointInShape(shape: Shape, px: number, py: number): boolean {
  const padding = 6;
  const bb = getBoundingBox(shape);
  return (
    px >= bb.x - padding &&
    px <= bb.x + bb.width + padding &&
    py >= bb.y - padding &&
    py <= bb.y + bb.height + padding
  );
}

export function getShapesAtPoint(shapes: Shape[], px: number, py: number): Shape[] {
  return [...shapes].reverse().filter((s) => isPointInShape(s, px, py));
}

export function getShapesInRect(
  shapes: Shape[],
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): Shape[] {
  const left = Math.min(rx, rx + rw);
  const top = Math.min(ry, ry + rh);
  const right = Math.max(rx, rx + rw);
  const bottom = Math.max(ry, ry + rh);
  return shapes.filter((shape) => {
    const bb = getBoundingBox(shape);
    return bb.x >= left && bb.y >= top && bb.x + bb.width <= right && bb.y + bb.height <= bottom;
  });
}

export function screenToWorld(screenX: number, screenY: number, viewport: Viewport) {
  return {
    x: (screenX - viewport.x) / viewport.zoom,
    y: (screenY - viewport.y) / viewport.zoom,
  };
}

export function worldToScreen(worldX: number, worldY: number, viewport: Viewport) {
  return {
    x: worldX * viewport.zoom + viewport.x,
    y: worldY * viewport.zoom + viewport.y,
  };
}

export function getMultiBoundingBox(shapes: Shape[]): BoundingBox | null {
  if (shapes.length === 0) return null;
  const boxes = shapes.map(getBoundingBox);
  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.width));
  const maxY = Math.max(...boxes.map((b) => b.y + b.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export const HANDLE_SIZE = 8;
export const ROTATION_HANDLE_OFFSET = 24;

export interface HandleInfo {
  index: number;
  x: number;
  y: number;
  cursor: string;
}

export function getResizeHandles(bb: BoundingBox): HandleInfo[] {
  const { x, y, width: w, height: h } = bb;
  const p = 6;
  return [
    { index: 0, x: x - p, y: y - p, cursor: 'nw-resize' },
    { index: 1, x: x + w / 2, y: y - p, cursor: 'n-resize' },
    { index: 2, x: x + w + p, y: y - p, cursor: 'ne-resize' },
    { index: 3, x: x - p, y: y + h / 2, cursor: 'w-resize' },
    { index: 4, x: x + w + p, y: y + h / 2, cursor: 'e-resize' },
    { index: 5, x: x - p, y: y + h + p, cursor: 'sw-resize' },
    { index: 6, x: x + w / 2, y: y + h + p, cursor: 's-resize' },
    { index: 7, x: x + w + p, y: y + h + p, cursor: 'se-resize' },
  ];
}

export function getRotationHandle(bb: BoundingBox): { x: number; y: number } {
  return {
    x: bb.x + bb.width / 2,
    y: bb.y - ROTATION_HANDLE_OFFSET,
  };
}

export function hitTestHandle(
  handle: HandleInfo,
  px: number,
  py: number,
): boolean {
  const r = HANDLE_SIZE;
  return Math.abs(px - handle.x) <= r && Math.abs(py - handle.y) <= r;
}

export function hitTestRotationHandle(
  bb: BoundingBox,
  px: number,
  py: number,
): boolean {
  const rh = getRotationHandle(bb);
  return Math.hypot(px - rh.x, py - rh.y) <= HANDLE_SIZE;
}
