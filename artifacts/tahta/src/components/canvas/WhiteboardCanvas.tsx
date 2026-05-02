import { useEffect, useRef, useCallback, useState } from 'react';
import rough from 'roughjs';
import { useCanvasStore } from '@/store/canvasStore';
import { useHistoryStore } from '@/store/historyStore';
import { Shape, createShape, ToolType, TextShape, LineShape } from '@/lib/shapes';
import { renderShape, drawSelectionBox } from '@/lib/renderer';
import {
  getBoundingBox,
  getMultiBoundingBox,
  getShapesAtPoint,
  getShapesInRect,
  screenToWorld,
  getResizeHandles,
  hitTestHandle,
  hitTestRotationHandle,
  HANDLE_SIZE,
} from '@/lib/geometry';
import { saveToStorage } from '@/lib/storage';

type RoughCanvas = ReturnType<typeof rough.canvas>;

interface SelectionBox {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

interface TextEditing {
  id: string;
  screenX: number;
  screenY: number;
  worldX: number;
  worldY: number;
  width: number;
}

type InteractionMode =
  | { type: 'idle' }
  | { type: 'panning'; startX: number; startY: number; startVpX: number; startVpY: number }
  | { type: 'drawing'; shapeId: string; startWX: number; startWY: number }
  | { type: 'selecting'; box: SelectionBox }
  | { type: 'moving'; startX: number; startY: number; origPositions: Map<string, { x: number; y: number }> }
  | { type: 'resizing'; handleIdx: number; startX: number; startY: number; origShape: Shape }
  | { type: 'rotating'; centerX: number; centerY: number; startAngle: number; origAngle: number; shapeId: string };

export function WhiteboardCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rcRef = useRef<RoughCanvas | null>(null);
  const modeRef = useRef<InteractionMode>({ type: 'idle' });
  const [inProgressShape, setInProgressShape] = useState<Shape | null>(null);
  const [selectionBox, setSelectionBox] = useState<SelectionBox | null>(null);
  const [textEditing, setTextEditing] = useState<TextEditing | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { shapes, selectedIds, activeTool, viewport, isSpaceHeld, currentStyle, addShape, updateShape, deleteShapes, setSelectedIds, setActiveTool, setViewport, setSpaceHeld, setShapes } = useCanvasStore();
  const { push, undo, redo } = useHistoryStore();

  // Initialize roughjs
  useEffect(() => {
    if (canvasRef.current && !rcRef.current) {
      rcRef.current = rough.canvas(canvasRef.current);
    }
  }, []);

  // Resize canvas to window
  useEffect(() => {
    const resize = () => {
      if (!canvasRef.current) return;
      canvasRef.current.width = window.innerWidth;
      canvasRef.current.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // Auto-save
  useEffect(() => {
    saveToStorage(shapes);
  }, [shapes]);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const rc = rcRef.current;
    if (!canvas || !rc) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(viewport.x, viewport.y);
    ctx.scale(viewport.zoom, viewport.zoom);

    // Draw all shapes
    for (const shape of shapes) {
      if (textEditing && shape.id === textEditing.id) continue; // skip text being edited
      renderShape(rc, ctx, shape);
    }

    // Draw in-progress shape
    if (inProgressShape) {
      renderShape(rc, ctx, inProgressShape);
    }

    // Draw selection handles
    if (selectedIds.length === 1) {
      const shape = shapes.find((s) => s.id === selectedIds[0]);
      if (shape) {
        const bb = getBoundingBox(shape);
        drawSelectionBox(ctx, bb, true);
      }
    } else if (selectedIds.length > 1) {
      const selected = shapes.filter((s) => selectedIds.includes(s.id));
      const multiBB = getMultiBoundingBox(selected);
      if (multiBB) drawSelectionBox(ctx, multiBB, false);
    }

    ctx.restore();

    // Draw selection box (screen space)
    if (selectionBox) {
      const { startX, startY, currentX, currentY } = selectionBox;
      const x = Math.min(startX, currentX);
      const y = Math.min(startY, currentY);
      const w = Math.abs(currentX - startX);
      const h = Math.abs(currentY - startY);
      ctx.save();
      ctx.fillStyle = 'rgba(79, 110, 247, 0.05)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#4f6ef7';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);
      ctx.restore();
    }
  }, [shapes, selectedIds, viewport, inProgressShape, selectionBox, textEditing]);

  // Keyboard shortcuts
  useEffect(() => {
    const TOOL_KEYS: Record<string, ToolType> = {
      v: 'select', r: 'rectangle', o: 'ellipse', d: 'diamond',
      a: 'arrow', l: 'line', p: 'pen', t: 'text', e: 'eraser', h: 'hand',
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') return;

      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if (mod && (e.key === 'Z' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); return; }
      if (mod && e.key === 'a') { e.preventDefault(); setSelectedIds(shapes.map((s) => s.id)); return; }
      if (mod && e.key === 'd') {
        e.preventDefault();
        if (selectedIds.length === 0) return;
        push(shapes);
        const selected = shapes.filter((s) => selectedIds.includes(s.id));
        const duped = selected.map((s) => ({ ...s, id: crypto.randomUUID(), x: s.x + 20, y: s.y + 20 }));
        const newShapes = [...shapes, ...duped] as Shape[];
        setShapes(newShapes);
        setSelectedIds(duped.map((s) => s.id));
        return;
      }
      if (mod && e.key === 'c') {
        const selected = shapes.filter((s) => selectedIds.includes(s.id));
        if (selected.length > 0) localStorage.setItem('tahta_clipboard', JSON.stringify(selected));
        return;
      }
      if (mod && e.key === 'v') {
        try {
          const raw = localStorage.getItem('tahta_clipboard');
          if (!raw) return;
          const copied = JSON.parse(raw) as Shape[];
          push(shapes);
          const pasted = copied.map((s) => ({ ...s, id: crypto.randomUUID(), x: s.x + 20, y: s.y + 20 }));
          setShapes([...shapes, ...pasted]);
          setSelectedIds(pasted.map((s) => s.id));
        } catch { /* ignore */ }
        return;
      }
      if (mod && e.key === 'x') {
        const selected = shapes.filter((s) => selectedIds.includes(s.id));
        if (selected.length > 0) localStorage.setItem('tahta_clipboard', JSON.stringify(selected));
        push(shapes);
        deleteShapes(selectedIds);
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length > 0) {
          push(shapes);
          deleteShapes(selectedIds);
        }
        return;
      }
      if (e.key === 'Escape') {
        setSelectedIds([]);
        setInProgressShape(null);
        if (textEditing) finishTextEditing();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        setSpaceHeld(true);
        return;
      }

      const lk = e.key.toLowerCase();
      if (!mod && TOOL_KEYS[lk]) {
        setActiveTool(TOOL_KEYS[lk]);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') setSpaceHeld(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [shapes, selectedIds, viewport, textEditing, push, undo, redo, setSelectedIds, setActiveTool, setSpaceHeld, deleteShapes, setShapes]);

  const finishTextEditing = useCallback(() => {
    if (!textEditing || !textareaRef.current) return;
    const text = textareaRef.current.value;
    if (text.trim()) {
      updateShape(textEditing.id, { text } as Partial<Shape>);
    } else {
      deleteShapes([textEditing.id]);
    }
    setTextEditing(null);
  }, [textEditing, updateShape, deleteShapes]);

  // Cursor logic
  const getCursor = useCallback((): string => {
    const mode = modeRef.current;
    if (mode.type === 'panning') return 'grabbing';
    if (isSpaceHeld || activeTool === 'hand') return 'grab';
    if (activeTool === 'eraser') return 'cell';
    if (activeTool === 'text') return 'text';
    if (activeTool === 'select') return 'default';
    return 'crosshair';
  }, [activeTool, isSpaceHeld]);

  const getMousePos = (e: React.MouseEvent | React.TouchEvent): { clientX: number; clientY: number } => {
    if ('touches' in e) {
      return { clientX: e.touches[0].clientX, clientY: e.touches[0].clientY };
    }
    return { clientX: e.clientX, clientY: e.clientY };
  };

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 1) { // middle mouse button
      e.preventDefault();
      modeRef.current = { type: 'panning', startX: e.clientX, startY: e.clientY, startVpX: viewport.x, startVpY: viewport.y };
      return;
    }
    if (e.button !== 0) return;

    // Finish text editing on click elsewhere
    if (textEditing) {
      finishTextEditing();
      return;
    }

    const tool = isSpaceHeld ? 'hand' : activeTool;
    const { clientX, clientY } = e;
    const world = screenToWorld(clientX, clientY, viewport);

    if (tool === 'hand') {
      modeRef.current = { type: 'panning', startX: clientX, startY: clientY, startVpX: viewport.x, startVpY: viewport.y };
      return;
    }

    if (tool === 'eraser') {
      const hit = getShapesAtPoint(shapes, world.x, world.y);
      if (hit.length > 0) {
        push(shapes);
        deleteShapes([hit[0].id]);
      }
      modeRef.current = { type: 'idle' };
      return;
    }

    if (tool === 'text') {
      push(shapes);
      const partial = createShape('text', world.x, world.y, currentStyle) as TextShape;
      const newShape: TextShape = { ...partial, text: '', width: 200, height: 100 } as TextShape;
      addShape(newShape as Shape);
      const screenPos = { x: clientX, y: clientY };
      setTextEditing({ id: newShape.id, screenX: screenPos.x, screenY: screenPos.y, worldX: world.x, worldY: world.y, width: 200 });
      setTimeout(() => textareaRef.current?.focus(), 50);
      return;
    }

    if (tool === 'select') {
      // Check if clicking on a resize handle of single selected shape
      if (selectedIds.length === 1) {
        const selShape = shapes.find((s) => s.id === selectedIds[0]);
        if (selShape) {
          const bb = getBoundingBox(selShape);
          const handles = getResizeHandles(bb);
          const worldMouse = world;
          const hitHandle = handles.find((h) => hitTestHandle(h, worldMouse.x, worldMouse.y));
          if (hitHandle) {
            modeRef.current = { type: 'resizing', handleIdx: hitHandle.index, startX: world.x, startY: world.y, origShape: { ...selShape } };
            return;
          }
          if (hitTestRotationHandle(bb, worldMouse.x, worldMouse.y)) {
            const cx = bb.x + bb.width / 2;
            const cy = bb.y + bb.height / 2;
            const startAngle = Math.atan2(world.y - cy, world.x - cx);
            modeRef.current = { type: 'rotating', centerX: cx, centerY: cy, startAngle, origAngle: selShape.angle, shapeId: selShape.id };
            return;
          }
        }
      }

      const hit = getShapesAtPoint(shapes, world.x, world.y);
      if (hit.length > 0) {
        const topShape = hit[0];
        if (e.shiftKey) {
          if (selectedIds.includes(topShape.id)) {
            setSelectedIds(selectedIds.filter((id) => id !== topShape.id));
          } else {
            setSelectedIds([...selectedIds, topShape.id]);
          }
        } else {
          if (!selectedIds.includes(topShape.id)) {
            setSelectedIds([topShape.id]);
          }
        }
        // Start moving
        const origPositions = new Map(
          shapes
            .filter((s) => (selectedIds.includes(s.id) || s.id === topShape.id))
            .map((s) => [s.id, { x: s.x, y: s.y }])
        );
        if (!e.shiftKey && !selectedIds.includes(topShape.id)) {
          origPositions.clear();
          origPositions.set(topShape.id, { x: topShape.x, y: topShape.y });
        }
        modeRef.current = { type: 'moving', startX: world.x, startY: world.y, origPositions };
      } else {
        if (!e.shiftKey) setSelectedIds([]);
        modeRef.current = { type: 'selecting', box: { startX: clientX, startY: clientY, currentX: clientX, currentY: clientY } };
        setSelectionBox({ startX: clientX, startY: clientY, currentX: clientX, currentY: clientY });
      }
      return;
    }

    // Drawing tools
    const partial = createShape(tool, world.x, world.y, currentStyle);
    const newShape: Shape = { ...partial, id: crypto.randomUUID() } as Shape;
    modeRef.current = { type: 'drawing', shapeId: newShape.id, startWX: world.x, startWY: world.y };
    setInProgressShape(newShape);
  }, [activeTool, isSpaceHeld, viewport, shapes, selectedIds, textEditing, push, addShape, deleteShapes, setSelectedIds, finishTextEditing]);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    const mode = modeRef.current;
    const { clientX, clientY } = e;
    const world = screenToWorld(clientX, clientY, viewport);

    if (mode.type === 'panning') {
      setViewport({
        x: mode.startVpX + (clientX - mode.startX),
        y: mode.startVpY + (clientY - mode.startY),
      });
      return;
    }

    if (mode.type === 'drawing') {
      setInProgressShape((prev) => {
        if (!prev) return null;
        const dx = world.x - mode.startWX;
        const dy = world.y - mode.startWY;

        switch (prev.type) {
          case 'rectangle':
            return { ...prev, width: dx, height: dy };
          case 'ellipse':
            return { ...prev, width: dx, height: dy };
          case 'diamond':
            return { ...prev, width: dx, height: dy };
          case 'line':
          case 'arrow':
            return { ...prev, points: [[0, 0], [dx, dy]] } as Shape;
          case 'pen': {
            const pPrev = prev as import('@/lib/shapes').PenShape;
            const relX = world.x - pPrev.x;
            const relY = world.y - pPrev.y;
            const pressure = 0.5;
            return {
              ...pPrev,
              points: [...pPrev.points, [relX, relY] as [number, number]],
              pressures: [...pPrev.pressures, pressure],
            } as Shape;
          }
          default:
            return prev;
        }
      });
      return;
    }

    if (mode.type === 'selecting') {
      const box = { ...mode.box, currentX: clientX, currentY: clientY };
      mode.box = box;
      setSelectionBox(box);
      return;
    }

    if (mode.type === 'moving') {
      const dx = world.x - mode.startX;
      const dy = world.y - mode.startY;
      mode.origPositions.forEach((orig, id) => {
        updateShape(id, { x: orig.x + dx, y: orig.y + dy });
      });
      return;
    }

    if (mode.type === 'resizing' && selectedIds.length === 1) {
      const orig = mode.origShape;
      const dx = world.x - mode.startX;
      const dy = world.y - mode.startY;

      if (!('width' in orig)) return;
      const origW = (orig as any).width;
      const origH = (orig as any).height;
      let newX = orig.x, newY = orig.y;
      let newW = origW, newH = origH;

      switch (mode.handleIdx) {
        case 0: newX = orig.x + dx; newY = orig.y + dy; newW = origW - dx; newH = origH - dy; break;
        case 1: newY = orig.y + dy; newH = origH - dy; break;
        case 2: newY = orig.y + dy; newW = origW + dx; newH = origH - dy; break;
        case 3: newX = orig.x + dx; newW = origW - dx; break;
        case 4: newW = origW + dx; break;
        case 5: newX = orig.x + dx; newW = origW - dx; newH = origH + dy; break;
        case 6: newH = origH + dy; break;
        case 7: newW = origW + dx; newH = origH + dy; break;
      }

      updateShape(selectedIds[0], { x: newX, y: newY, width: newW, height: newH } as Partial<Shape>);
      return;
    }

    if (mode.type === 'rotating') {
      const angle = Math.atan2(world.y - mode.centerY, world.x - mode.centerX);
      const deltaAngle = angle - mode.startAngle;
      updateShape(mode.shapeId, { angle: mode.origAngle + deltaAngle });
      return;
    }

    // Eraser continuous erase on drag
    if (activeTool === 'eraser' && e.buttons === 1) {
      const hit = getShapesAtPoint(shapes, world.x, world.y);
      if (hit.length > 0) {
        deleteShapes([hit[0].id]);
      }
    }
  }, [viewport, selectedIds, shapes, activeTool, setViewport, updateShape, deleteShapes]);

  const onMouseUp = useCallback((e: React.MouseEvent) => {
    const mode = modeRef.current;

    if (mode.type === 'drawing') {
      const shape = inProgressShape;
      if (shape) {
        // Check if shape is non-trivial
        let isTrivial = false;
        if ('width' in shape && 'height' in shape) {
          isTrivial = Math.abs((shape as any).width) < 2 && Math.abs((shape as any).height) < 2;
        }
        if (shape.type === 'pen') isTrivial = (shape as any).points.length < 2;
        if (shape.type === 'line' || shape.type === 'arrow') {
          const s = shape as LineShape;
          const [p1, p2] = [s.points[0], s.points[s.points.length - 1]];
          isTrivial = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) < 2;
        }

        if (!isTrivial) {
          push(shapes);
          addShape(shape);
          setSelectedIds([shape.id]);
          setActiveTool('select');
        }
      }
      setInProgressShape(null);
    }

    if (mode.type === 'selecting') {
      const { startX, startY, currentX, currentY } = mode.box;
      const minX = Math.min(startX, currentX);
      const minY = Math.min(startY, currentY);
      const maxX = Math.max(startX, currentX);
      const maxY = Math.max(startY, currentY);

      if (maxX - minX > 4 || maxY - minY > 4) {
        const wMin = screenToWorld(minX, minY, viewport);
        const wMax = screenToWorld(maxX, maxY, viewport);
        const inBox = getShapesInRect(shapes, wMin.x, wMin.y, wMax.x - wMin.x, wMax.y - wMin.y);
        setSelectedIds(inBox.map((s) => s.id));
      }
      setSelectionBox(null);
    }

    if (mode.type === 'moving' && mode.origPositions.size > 0) {
      // History was pushed at start of drag (on mousedown)
    }

    if (mode.type === 'resizing' || mode.type === 'rotating') {
      push(shapes);
    }

    modeRef.current = { type: 'idle' };
  }, [inProgressShape, shapes, viewport, push, addShape, setSelectedIds]);

  // Wheel zoom
  const onWheel = useCallback((e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();

    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.min(Math.max(viewport.zoom * zoomFactor, 0.1), 5);
    const rect = canvasRef.current!.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    setViewport({
      zoom: newZoom,
      x: cx - (cx - viewport.x) * (newZoom / viewport.zoom),
      y: cy - (cy - viewport.y) * (newZoom / viewport.zoom),
    });
  }, [viewport, setViewport]);

  // Touch events
  const touchDataRef = useRef<{ dist: number; vx: number; vy: number } | null>(null);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const vx = (t1.clientX + t2.clientX) / 2;
      const vy = (t1.clientY + t2.clientY) / 2;
      touchDataRef.current = { dist, vx, vy };
      modeRef.current = { type: 'panning', startX: vx, startY: vy, startVpX: viewport.x, startVpY: viewport.y };
      return;
    }
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const synth = { clientX: touch.clientX, clientY: touch.clientY, button: 0, shiftKey: false, buttons: 1 } as React.MouseEvent;
      onMouseDown(synth);
    }
  }, [viewport, onMouseDown]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 2 && touchDataRef.current) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const newDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const newVx = (t1.clientX + t2.clientX) / 2;
      const newVy = (t1.clientY + t2.clientY) / 2;

      const scale = newDist / touchDataRef.current.dist;
      const newZoom = Math.min(Math.max(viewport.zoom * scale, 0.1), 5);

      setViewport({
        zoom: newZoom,
        x: newVx - (touchDataRef.current.vx - viewport.x) * scale,
        y: newVy - (touchDataRef.current.vy - viewport.y) * scale,
        // pan
      });
      touchDataRef.current = { dist: newDist, vx: newVx, vy: newVy };
      return;
    }
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const synth = { clientX: touch.clientX, clientY: touch.clientY, buttons: 1 } as React.MouseEvent;
      onMouseMove(synth);
    }
  }, [viewport, setViewport, onMouseMove]);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    touchDataRef.current = null;
    const synth = { button: 0 } as React.MouseEvent;
    onMouseUp(synth);
  }, [onMouseUp]);

  // Double-click to edit text
  const onDoubleClick = useCallback((e: React.MouseEvent) => {
    const world = screenToWorld(e.clientX, e.clientY, viewport);
    const hit = getShapesAtPoint(shapes, world.x, world.y);
    const textShape = hit.find((s) => s.type === 'text') as TextShape | undefined;
    if (textShape) {
      setTextEditing({
        id: textShape.id,
        screenX: e.clientX,
        screenY: e.clientY,
        worldX: textShape.x,
        worldY: textShape.y,
        width: textShape.width,
      });
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.value = textShape.text;
          textareaRef.current.focus();
        }
      }, 30);
    }
  }, [viewport, shapes]);

  // Text editing position
  const getTextEditingStyle = (): React.CSSProperties => {
    if (!textEditing) return {};
    const screen = {
      x: textEditing.worldX * viewport.zoom + viewport.x,
      y: textEditing.worldY * viewport.zoom + viewport.y,
    };
    const textShape = shapes.find((s) => s.id === textEditing.id) as TextShape | undefined;
    const fontSize = textShape ? { S: 14, M: 18, L: 24, XL: 32 }[textShape.fontSize] : 18;
    const scaledFont = fontSize * viewport.zoom;

    return {
      position: 'fixed',
      left: screen.x,
      top: screen.y,
      minWidth: `${textEditing.width * viewport.zoom}px`,
      fontSize: `${scaledFont}px`,
      lineHeight: '1.4',
      border: '2px solid #4f6ef7',
      borderRadius: '4px',
      padding: '2px 4px',
      outline: 'none',
      background: 'rgba(255,255,255,0.1)',
      color: textShape?.strokeColor ?? 'inherit',
      fontFamily: textShape?.fontFamily === 'hand'
        ? "'Caveat', cursive"
        : textShape?.fontFamily === 'code'
          ? "'Fira Code', monospace"
          : "'Inter', sans-serif",
      resize: 'none',
      overflow: 'hidden',
      zIndex: 60,
      textAlign: (textShape?.textAlign ?? 'left') as CanvasTextAlign,
      backdropFilter: 'blur(2px)',
    };
  };

  const cursor = getCursor();

  return (
    <>
      <canvas
        ref={canvasRef}
        data-testid="canvas-main"
        className="fixed inset-0"
        style={{ cursor, touchAction: 'none' }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onWheel={onWheel}
        onDoubleClick={onDoubleClick}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      />
      {textEditing && (
        <textarea
          ref={textareaRef}
          data-testid="textarea-text-input"
          style={getTextEditingStyle()}
          rows={3}
          onBlur={finishTextEditing}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              finishTextEditing();
            }
          }}
          onChange={(e) => {
            const shape = shapes.find((s) => s.id === textEditing.id) as TextShape | undefined;
            if (shape) updateShape(textEditing.id, { text: e.target.value } as Partial<Shape>);
          }}
          placeholder="Metin yazın..."
        />
      )}
    </>
  );
}
