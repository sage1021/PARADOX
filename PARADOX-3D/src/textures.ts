import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

function canvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  return c.getContext('2d') as CanvasRenderingContext2D;
}

function makeTex(key: string, size: number, paint: (c: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  if (cache.has(key)) return cache.get(key)!;
  const c = canvas(size);
  const ctx = ctx2d(c);
  paint(c, ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cache.set(key, tex);
  return tex;
}

function makeDataTex(key: string, size: number, paint: (c: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => void, colorSpace: THREE.ColorSpace = THREE.NoColorSpace): THREE.CanvasTexture {
  if (cache.has(key)) return cache.get(key)!;
  const c = canvas(size);
  const ctx = ctx2d(c);
  paint(c, ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cache.set(key, tex);
  return tex;
}

function noise(ctx: CanvasRenderingContext2D, size: number, amp: number, scale: number, base: string): void {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < size * size * 0.06; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 128 + (Math.random() - 0.5) * amp;
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(x, y, 1 + Math.random() * scale, 1 + Math.random() * scale);
  }
}

export function skinBase(hex: number): THREE.CanvasTexture {
  const key = 'skinBase_' + hex.toString(16);
  return makeTex(key, 128, (c, ctx) => {
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, c.width, c.height);
    // subtle variation
    for (let i = 0; i < 600; i++) {
      const x = Math.random() * c.width;
      const y = Math.random() * c.height;
      const dr = (Math.random() - 0.5) * 18;
      ctx.fillStyle = `rgba(${r + dr},${g + dr * 0.7},${b + dr * 0.5},0.18)`;
      ctx.fillRect(x, y, 2, 2);
    }
    // freckle-ish specks
    for (let i = 0; i < 80; i++) {
      const x = Math.random() * c.width;
      const y = Math.random() * c.height;
      ctx.fillStyle = `rgba(${r - 30},${g - 20},${b - 20},0.25)`;
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

export function skinNormal(): THREE.CanvasTexture {
  const key = 'skinNormal';
  return makeDataTex(key, 128, (c, ctx) => {
    ctx.fillStyle = 'rgb(128,128,255)';
    ctx.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 400; i++) {
      const x = Math.random() * c.width;
      const y = Math.random() * c.height;
      const nx = 128 + (Math.random() - 0.5) * 40;
      const ny = 128 + (Math.random() - 0.5) * 40;
      ctx.fillStyle = `rgb(${nx},${ny},255)`;
      ctx.fillRect(x, y, 2, 2);
    }
  }, THREE.NoColorSpace);
}

export function fabricBase(hex: number, weave: 'plain' | 'knit' = 'plain'): THREE.CanvasTexture {
  const key = 'fabricBase_' + hex.toString(16) + '_' + weave;
  return makeTex(key, 128, (c, ctx) => {
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, c.width, c.height);
    // weave lines
    ctx.strokeStyle = `rgba(${Math.max(0, r - 25)},${Math.max(0, g - 25)},${Math.max(0, b - 25)},0.5)`;
    const step = weave === 'knit' ? 6 : 4;
    for (let y = 0; y < c.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(c.width, y);
      ctx.stroke();
    }
    for (let x = 0; x < c.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, c.height);
      ctx.stroke();
    }
    // lint
    for (let i = 0; i < 300; i++) {
      const x = Math.random() * c.width;
      const y = Math.random() * c.height;
      ctx.fillStyle = `rgba(${r + 15},${g + 15},${b + 15},0.15)`;
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

export function fabricNormal(): THREE.CanvasTexture {
  const key = 'fabricNormal';
  return makeDataTex(key, 128, (c, ctx) => {
    ctx.fillStyle = 'rgb(128,128,255)';
    ctx.fillRect(0, 0, c.width, c.height);
    const step = 4;
    for (let y = 0; y < c.height; y += step) {
      for (let x = 0; x < c.width; x += step) {
        const nx = 128 + (Math.random() - 0.5) * 30;
        const ny = 128 + (Math.random() - 0.5) * 30;
        ctx.fillStyle = `rgb(${nx},${ny},240)`;
        ctx.fillRect(x, y, step, step);
      }
    }
  }, THREE.NoColorSpace);
}

export function fabricRoughness(): THREE.CanvasTexture {
  const key = 'fabricRoughness';
  return makeDataTex(key, 64, (c, ctx) => {
    ctx.fillStyle = 'rgb(200,200,200)';
    ctx.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 200; i++) {
      const x = Math.random() * c.width;
      const y = Math.random() * c.height;
      const v = 180 + Math.random() * 50;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }, THREE.NoColorSpace);
}

export function metalBase(hex: number): THREE.CanvasTexture {
  const key = 'metalBase_' + hex.toString(16);
  return makeTex(key, 128, (c, ctx) => {
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, c.width, c.height);
    // brushed strokes
    for (let i = 0; i < 60; i++) {
      const y = Math.random() * c.height;
      const h = 1 + Math.random() * 2;
      ctx.fillStyle = `rgba(${r + 20},${g + 20},${b + 20},0.3)`;
      ctx.fillRect(0, y, c.width, h);
    }
  });
}

export function metalNormal(): THREE.CanvasTexture {
  const key = 'metalNormal';
  return makeDataTex(key, 128, (c, ctx) => {
    ctx.fillStyle = 'rgb(128,128,255)';
    ctx.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 80; i++) {
      const y = Math.random() * c.height;
      ctx.fillStyle = `rgb(140,120,255)`;
      ctx.fillRect(0, y, c.width, 1);
    }
  }, THREE.NoColorSpace);
}

export function stoneBase(hex: number): THREE.CanvasTexture {
  const key = 'stoneBase_' + hex.toString(16);
  return makeTex(key, 128, (c, ctx) => {
    noise(ctx, c.width, 60, 2, `rgb(${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255})`);
    for (let i = 0; i < 120; i++) {
      const x = Math.random() * c.width;
      const y = Math.random() * c.height;
      const v = 90 + Math.random() * 60;
      ctx.fillStyle = `rgba(${v},${v - 8},${v - 18},0.25)`;
      ctx.fillRect(x, y, 3, 3);
    }
  });
}

export function woodBase(hex: number): THREE.CanvasTexture {
  const key = 'woodBase_' + hex.toString(16);
  return makeTex(key, 128, (c, ctx) => {
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 30; i++) {
      const y = (i / 30) * c.height;
      const h = 2 + Math.random() * 3;
      ctx.fillStyle = `rgba(${Math.max(0, r - 20)},${Math.max(0, g - 16)},${Math.max(0, b - 12)},0.4)`;
      ctx.fillRect(0, y, c.width, h);
    }
  });
}

export function hairBase(hex: number): THREE.CanvasTexture {
  const key = 'hairBase_' + hex.toString(16);
  return makeTex(key, 128, (c, ctx) => {
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 500; i++) {
      const x = Math.random() * c.width;
      const y = Math.random() * c.height;
      ctx.fillStyle = `rgba(${Math.max(0, r - 30)},${Math.max(0, g - 25)},${Math.max(0, b - 20)},0.4)`;
      ctx.fillRect(x, y, 1, 3 + Math.random() * 4);
    }
  });
}

export function grassBase(): THREE.CanvasTexture {
  const key = 'grassBase';
  return makeTex(key, 128, (c, ctx) => {
    ctx.fillStyle = 'rgb(46,78,40)';
    ctx.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 800; i++) {
      const x = Math.random() * c.width;
      const y = Math.random() * c.height;
      const v = 30 + Math.random() * 60;
      ctx.fillStyle = `rgba(${40 + v},${70 + v},${30 + v * 0.5},0.5)`;
      ctx.fillRect(x, y, 1, 2 + Math.random() * 3);
    }
  });
}

export function sandBase(): THREE.CanvasTexture {
  const key = 'sandBase';
  return makeTex(key, 128, (c, ctx) => {
    ctx.fillStyle = 'rgb(196,164,112)';
    ctx.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 1200; i++) {
      const x = Math.random() * c.width;
      const y = Math.random() * c.height;
      const v = 180 + Math.random() * 40;
      ctx.fillStyle = `rgba(${v},${v - 20},${v - 50},0.35)`;
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

export function repeat(t: THREE.CanvasTexture, rx: number, ry: number): THREE.CanvasTexture {
  t.repeat.set(rx, ry);
  return t;
}