// lib/cloudTexture.ts

/** Детерминированный генератор — облака одинаковы при каждой загрузке. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Кучевое облако: плоское основание, купол сверху, рваные края.
 *
 * Ключ к тому, чтобы это читалось облаком, а не туманом — плотное ядро.
 * Мягкий радиальный градиент от края до края даёт размытое пятно;
 * здесь у градиента есть плато почти до самого края, и только последние
 * проценты радиуса уходят в прозрачность.
 */
export function makeCloudCanvas(seed: number, wispy = false) {
  const W = 512;
  const H = 320;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rand = mulberry32(seed);
  const baseY = wispy ? H * 0.6 : H * 0.74;

  type Puff = { x: number; y: number; r: number };
  const puffs: Puff[] = [];

  if (wispy) {
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      puffs.push({
        x: W * (0.08 + u * 0.84),
        y: baseY - H * (0.04 + Math.sin(u * Math.PI) * 0.14 + rand() * 0.05),
        r: H * (0.07 + Math.sin(u * Math.PI) * 0.1 + rand() * 0.03),
      });
    }
  } else {
    puffs.push({ x: W * 0.5, y: baseY - H * 0.26, r: H * 0.32 });
    puffs.push({ x: W * 0.32, y: baseY - H * 0.16, r: H * 0.25 });
    puffs.push({ x: W * 0.69, y: baseY - H * 0.18, r: H * 0.26 });
    puffs.push({ x: W * 0.18, y: baseY - H * 0.07, r: H * 0.18 });
    puffs.push({ x: W * 0.83, y: baseY - H * 0.08, r: H * 0.19 });
    puffs.push({ x: W * 0.43, y: baseY - H * 0.36, r: H * 0.18 });
    puffs.push({ x: W * 0.61, y: baseY - H * 0.34, r: H * 0.16 });

    for (let i = 0; i < 12; i++) {
      puffs.push({
        x: W * (0.1 + rand() * 0.8),
        y: baseY - H * (0.02 + rand() * 0.26),
        r: H * (0.07 + rand() * 0.13),
      });
    }
  }

  // 1. Силуэт с плотным ядром.
  for (const p of puffs) {
    const g = ctx.createRadialGradient(p.x, p.y, p.r * 0.15, p.x, p.y, p.r);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.97)');
    g.addColorStop(0.88, 'rgba(255,255,255,0.52)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Плоское основание.
  ctx.globalCompositeOperation = 'destination-out';

  const cutTop = baseY - H * 0.03;
  const cut = ctx.createLinearGradient(0, cutTop, 0, H);
  cut.addColorStop(0, 'rgba(0,0,0,0)');
  cut.addColorStop(wispy ? 0.5 : 0.3, 'rgba(0,0,0,0.72)');
  cut.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = cut;
  ctx.fillRect(0, cutTop, W, H - cutTop);

  // 3. Рваные края.
  for (let i = 0; i < 26; i++) {
    const p = puffs[Math.floor(rand() * puffs.length)];
    const a = rand() * Math.PI * 2;
    const d = p.r * (0.85 + rand() * 0.3);
    const x = p.x + Math.cos(a) * d;
    const y = p.y + Math.sin(a) * d * 0.75;
    const r = p.r * (0.16 + rand() * 0.26);

    const hole = ctx.createRadialGradient(x, y, 0, x, y, r);
    hole.addColorStop(0, 'rgba(0,0,0,0.85)');
    hole.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hole;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Объём: холодная тень снизу, тёплый свет сверху.
  ctx.globalCompositeOperation = 'source-atop';

  const shade = ctx.createLinearGradient(0, H * 0.16, 0, baseY);
  shade.addColorStop(0, 'rgba(255,255,255,0)');
  shade.addColorStop(0.5, 'rgba(196,213,226,0.16)');
  shade.addColorStop(1, 'rgba(150,175,194,0.46)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  const light = ctx.createLinearGradient(0, H * 0.06, 0, H * 0.44);
  light.addColorStop(0, 'rgba(255,252,242,0.55)');
  light.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, W, H);

  ctx.globalCompositeOperation = 'source-over';

  return canvas;
}

/** Готовая картинка для CSS — там, где WebGL избыточен. */
export function makeCloudDataUrl(seed: number, wispy = false) {
  if (typeof document === 'undefined') return '';
  return makeCloudCanvas(seed, wispy).toDataURL('image/png');
}