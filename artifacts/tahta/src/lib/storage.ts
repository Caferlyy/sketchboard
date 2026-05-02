import { Shape } from './shapes';

const STORAGE_KEY = 'tahta_canvas';
const SAVE_INTERVAL = 2000;

let saveTimer: ReturnType<typeof setTimeout> | null = null;

export function saveToStorage(shapes: Shape[]) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(shapes));
    } catch {
      // storage quota exceeded — ignore
    }
  }, SAVE_INTERVAL);
}

export function loadFromStorage(): Shape[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    // Migrate old shapes: hachure+transparent → none fill (old default)
    const migrated = (parsed as Shape[]).map((shape) => {
      const s = shape as any;
      if (!s.fillStyle || s.fillStyle === 'hachure') {
        if (!s.fillColor || s.fillColor === 'transparent') {
          return { ...s, fillStyle: 'none', fillColor: '#e5dbff' };
        }
      }
      return s;
    });
    return migrated as Shape[];
  } catch {
    return null;
  }
}

export function clearStorage() {
  localStorage.removeItem(STORAGE_KEY);
}
