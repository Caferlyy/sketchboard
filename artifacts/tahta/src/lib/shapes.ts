export type ToolType = 'select' | 'rectangle' | 'ellipse' | 'diamond' | 'arrow' | 'line' | 'pen' | 'text' | 'eraser' | 'hand';

export interface BaseShape {
  id: string;
  type: ToolType;
  x: number;
  y: number;
  strokeColor: string;
  fillColor: string;
  fillStyle: 'none' | 'hachure' | 'cross-hatch' | 'solid';
  strokeWidth: 1 | 2 | 4;
  strokeStyle: 'solid' | 'dashed' | 'dotted';
  roughness: 0 | 1 | 2;
  opacity: number;
  angle: number;
}

export interface RectangleShape extends BaseShape {
  type: 'rectangle';
  width: number;
  height: number;
  roundness: 'sharp' | 'round';
}

export interface EllipseShape extends BaseShape {
  type: 'ellipse';
  width: number;
  height: number;
}

export interface DiamondShape extends BaseShape {
  type: 'diamond';
  width: number;
  height: number;
}

export interface LineShape extends BaseShape {
  type: 'line' | 'arrow';
  points: [number, number][];
}

export interface PenShape extends BaseShape {
  type: 'pen';
  points: [number, number][];
  pressures: number[];
}

export interface TextShape extends BaseShape {
  type: 'text';
  text: string;
  fontSize: 'S' | 'M' | 'L' | 'XL';
  fontFamily: 'hand' | 'normal' | 'code';
  textAlign: 'left' | 'center' | 'right';
  width: number;
  height: number;
}

export type Shape = RectangleShape | EllipseShape | DiamondShape | LineShape | PenShape | TextShape;

export interface StyleOverride {
  strokeColor?: string;
  fillColor?: string;
  fillStyle?: 'none' | 'hachure' | 'cross-hatch' | 'solid';
  strokeWidth?: 1 | 2 | 4;
  strokeStyle?: 'solid' | 'dashed' | 'dotted';
  roughness?: 0 | 1 | 2;
  opacity?: number;
}

export const createShape = (type: ToolType, x: number, y: number, style?: StyleOverride): Partial<Shape> => {
  const base: BaseShape = {
    id: crypto.randomUUID(),
    type,
    x,
    y,
    strokeColor: style?.strokeColor ?? '#1a1a1a',
    fillColor: style?.fillColor ?? '#e5dbff',
    fillStyle: style?.fillStyle ?? 'none',
    strokeWidth: style?.strokeWidth ?? 2,
    strokeStyle: style?.strokeStyle ?? 'solid',
    roughness: style?.roughness ?? 1,
    opacity: style?.opacity ?? 100,
    angle: 0,
  };

  switch (type) {
    case 'rectangle': return { ...base, width: 0, height: 0, roundness: 'sharp' } as RectangleShape;
    case 'ellipse': return { ...base, width: 0, height: 0 } as EllipseShape;
    case 'diamond': return { ...base, width: 0, height: 0 } as DiamondShape;
    case 'line':
    case 'arrow': return { ...base, points: [[0, 0], [0, 0]] } as LineShape;
    case 'pen': return { ...base, points: [[0, 0]], pressures: [0.5] } as PenShape;
    case 'text': return { ...base, text: '', fontSize: 'M', fontFamily: 'hand', textAlign: 'left', width: 100, height: 30 } as TextShape;
    default: return base as Shape;
  }
};
