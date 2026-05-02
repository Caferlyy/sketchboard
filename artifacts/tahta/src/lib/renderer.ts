import rough from 'roughjs';
import { getStroke } from 'perfect-freehand';
import { Shape, LineShape, PenShape, TextShape, RectangleShape, EllipseShape, DiamondShape } from './shapes';
import { getBoundingBox, getResizeHandles, getRotationHandle, HANDLE_SIZE, BoundingBox } from './geometry';

type RoughCanvas = ReturnType<typeof rough.canvas>;

function getLineDash(style: 'solid' | 'dashed' | 'dotted'): number[] | undefined {
  if (style === 'dashed') return [10, 6];
  if (style === 'dotted') return [3, 7];
  return undefined;
}

function getFontSize(size: 'S' | 'M' | 'L' | 'XL'): number {
  return { S: 14, M: 18, L: 24, XL: 32 }[size];
}

function getFontFamily(family: 'hand' | 'normal' | 'code'): string {
  return {
    hand: "'Caveat', 'Comic Sans MS', cursive",
    normal: "'Inter', system-ui, sans-serif",
    code: "'Fira Code', 'Courier New', monospace",
  }[family];
}

function getSvgPathFromStroke(stroke: number[][]): string {
  if (!stroke.length) return '';
  const d: (string | number)[] = [];
  d.push('M', stroke[0][0], stroke[0][1]);
  for (let i = 1; i < stroke.length - 1; i++) {
    const mx = (stroke[i][0] + stroke[i + 1][0]) / 2;
    const my = (stroke[i][1] + stroke[i + 1][1]) / 2;
    d.push('Q', stroke[i][0], stroke[i][1], mx, my);
  }
  d.push('Z');
  return d.join(' ');
}

export function renderShape(rc: RoughCanvas, ctx: CanvasRenderingContext2D, shape: Shape) {
  ctx.save();
  ctx.globalAlpha = shape.opacity / 100;

  const lineDash = getLineDash(shape.strokeStyle);

  const options: Record<string, unknown> = {
    stroke: shape.strokeColor,
    strokeWidth: shape.strokeWidth,
    roughness: shape.roughness,
    ...(lineDash ? { strokeLineDash: lineDash } : {}),
    ...(shape.fillColor !== 'transparent' && shape.fillStyle !== 'none'
      ? {
          fill: shape.fillColor,
          fillStyle: shape.fillStyle === 'cross-hatch' ? 'cross-hatch' : shape.fillStyle,
          fillWeight: shape.strokeWidth * 0.8,
          hachureGap: shape.strokeWidth * 3 + 4,
        }
      : { fill: 'none' }),
  };

  if (shape.angle !== 0) {
    const bb = getBoundingBox(shape);
    const cx = bb.x + bb.width / 2;
    const cy = bb.y + bb.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate(shape.angle);
    ctx.translate(-cx, -cy);
  }

  switch (shape.type) {
    case 'rectangle': {
      const s = shape as RectangleShape;
      const x = Math.min(s.x, s.x + s.width);
      const y = Math.min(s.y, s.y + s.height);
      const w = Math.abs(s.width);
      const h = Math.abs(s.height);
      rc.rectangle(x, y, w, h, options as any);
      break;
    }
    case 'ellipse': {
      const s = shape as EllipseShape;
      const cx = s.x + s.width / 2;
      const cy = s.y + s.height / 2;
      rc.ellipse(cx, cy, Math.abs(s.width), Math.abs(s.height), options as any);
      break;
    }
    case 'diamond': {
      const s = shape as DiamondShape;
      const x = Math.min(s.x, s.x + s.width);
      const y = Math.min(s.y, s.y + s.height);
      const w = Math.abs(s.width);
      const h = Math.abs(s.height);
      rc.polygon(
        [
          [x + w / 2, y],
          [x + w, y + h / 2],
          [x + w / 2, y + h],
          [x, y + h / 2],
        ],
        options as any,
      );
      break;
    }
    case 'line': {
      const s = shape as LineShape;
      if (s.points.length >= 2) {
        const p1 = s.points[0];
        const p2 = s.points[s.points.length - 1];
        rc.line(s.x + p1[0], s.y + p1[1], s.x + p2[0], s.y + p2[1], options as any);
      }
      break;
    }
    case 'arrow': {
      const s = shape as LineShape;
      if (s.points.length >= 2) {
        const p1 = s.points[0];
        const p2 = s.points[s.points.length - 1];
        const x1 = s.x + p1[0];
        const y1 = s.y + p1[1];
        const x2 = s.x + p2[0];
        const y2 = s.y + p2[1];
        rc.line(x1, y1, x2, y2, options as any);
        // Arrowhead
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const arrowLen = 14 + shape.strokeWidth * 2;
        const arrowAngle = Math.PI / 6;
        ctx.save();
        ctx.strokeStyle = shape.strokeColor;
        ctx.lineWidth = shape.strokeWidth;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 - arrowLen * Math.cos(angle - arrowAngle),
          y2 - arrowLen * Math.sin(angle - arrowAngle),
        );
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 - arrowLen * Math.cos(angle + arrowAngle),
          y2 - arrowLen * Math.sin(angle + arrowAngle),
        );
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'pen': {
      const s = shape as PenShape;
      if (s.points.length > 1) {
        const absolutePoints = s.points.map((p, i) => [
          p[0] + s.x,
          p[1] + s.y,
          s.pressures[i] ?? 0.5,
        ]);
        const stroke = getStroke(absolutePoints, {
          size: s.strokeWidth * 4,
          thinning: 0.5,
          smoothing: 0.5,
          streamline: 0.5,
        });
        const pathStr = getSvgPathFromStroke(stroke);
        if (pathStr) {
          const path = new Path2D(pathStr);
          ctx.fillStyle = s.strokeColor;
          ctx.fill(path);
        }
      }
      break;
    }
    case 'text': {
      const s = shape as TextShape;
      const fontSize = getFontSize(s.fontSize);
      const fontFamily = getFontFamily(s.fontFamily);
      ctx.font = `${fontSize}px ${fontFamily}`;
      ctx.fillStyle = s.strokeColor;
      ctx.textAlign = s.textAlign as CanvasTextAlign;
      ctx.textBaseline = 'top';
      const lines = (s.text || ' ').split('\n');
      const lineHeight = fontSize * 1.4;
      const startX =
        s.textAlign === 'center'
          ? s.x + s.width / 2
          : s.textAlign === 'right'
            ? s.x + s.width
            : s.x;
      lines.forEach((line, i) => {
        ctx.fillText(line, startX, s.y + i * lineHeight);
      });
      break;
    }
  }

  ctx.restore();
}

export function drawSelectionBox(
  ctx: CanvasRenderingContext2D,
  bb: BoundingBox,
  showHandles: boolean,
) {
  ctx.save();
  const { x, y, width: w, height: h } = bb;
  const p = 6;

  ctx.strokeStyle = '#4f6ef7';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 3]);
  ctx.strokeRect(x - p, y - p, w + p * 2, h + p * 2);
  ctx.setLineDash([]);

  if (showHandles) {
    const handles = getResizeHandles(bb);
    handles.forEach(({ x: hx, y: hy }) => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#4f6ef7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.rect(hx - HANDLE_SIZE / 2, hy - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE);
      ctx.fill();
      ctx.stroke();
    });

    const rh = getRotationHandle(bb);
    ctx.strokeStyle = '#4f6ef7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bb.x + w / 2, bb.y - p);
    ctx.lineTo(rh.x, rh.y);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(rh.x, rh.y, HANDLE_SIZE / 2 + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
