// components/SplashScreen.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { startWeddingAudio } from '../lib/Weddingaudio';

const GROOM_NAME = 'Рауанбек';
const BRIDE_NAME = 'Аруна';

const FLY_DURATION = 5.0;
const START_Z = 150;
const END_Z = 0;
const START_FOV = 84;
const END_FOV = 54;

/* ---------------------------------------------------------------------- */
/* Текстура облака                                                         */
/* ---------------------------------------------------------------------- */

/** Детерминированный генератор — облака одинаковы при каждой загрузке. */
function mulberry32(seed: number) {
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
function makeCloudTexture(seed: number, wispy = false) {
  const W = 512;
  const H = 320;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.Texture();

  const rand = mulberry32(seed);
  const baseY = wispy ? H * 0.6 : H * 0.74;

  type Puff = { x: number; y: number; r: number };
  const puffs: Puff[] = [];

  if (wispy) {
    // Вытянутое перистое облако.
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      puffs.push({
        x: W * (0.08 + u * 0.84),
        y: baseY - H * (0.04 + Math.sin(u * Math.PI) * 0.14 + rand() * 0.05),
        r: H * (0.07 + Math.sin(u * Math.PI) * 0.1 + rand() * 0.03),
      });
    }
  } else {
    // Основной купол.
    puffs.push({ x: W * 0.5, y: baseY - H * 0.26, r: H * 0.32 });
    puffs.push({ x: W * 0.32, y: baseY - H * 0.16, r: H * 0.25 });
    puffs.push({ x: W * 0.69, y: baseY - H * 0.18, r: H * 0.26 });
    puffs.push({ x: W * 0.18, y: baseY - H * 0.07, r: H * 0.18 });
    puffs.push({ x: W * 0.83, y: baseY - H * 0.08, r: H * 0.19 });
    puffs.push({ x: W * 0.43, y: baseY - H * 0.36, r: H * 0.18 });
    puffs.push({ x: W * 0.61, y: baseY - H * 0.34, r: H * 0.16 });

    // Мелкие бугры для неровного силуэта.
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

  // 3. Рваные края — выгрызаем случайные лунки по контуру.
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

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/* ---------------------------------------------------------------------- */
/* Поле облаков                                                            */
/* ---------------------------------------------------------------------- */

interface CloudItem {
  position: [number, number, number];
  width: number;
  height: number;
  mirrored: boolean;
  opacity: number;
  drift: number;
  phase: number;
  variant: number;
  tint: string;
}

function CloudField({ count }: { count: number }) {
  const textures = useMemo(
    () => [
      makeCloudTexture(11),
      makeCloudTexture(37),
      makeCloudTexture(73),
      makeCloudTexture(101, true),
    ],
    [],
  );

  const materials = useRef<(THREE.SpriteMaterial | null)[]>([]);
  const sprites = useRef<(THREE.Sprite | null)[]>([]);

  const clouds = useMemo<CloudItem[]>(() => {
    const rand = mulberry32(2026);
    const list: CloudItem[] = [];

    for (let i = 0; i < count; i++) {
      // Каждое второе облако ставим в коридор пролёта — камера
      // должна проходить сквозь них, иначе эффекта полёта нет.
      const inCorridor = i % 2 === 0;

      const x = inCorridor
        ? (rand() - 0.5) * 14
        : (rand() - 0.5) * 90;

      const y = inCorridor
        ? -2 + rand() * 10
        : -22 + rand() * 46;

      const z = -40 + rand() * (START_Z + 60);

      const w = inCorridor ? 20 + rand() * 26 : 26 + rand() * 44;

      // Дальние облака чуть холоднее — воздушная перспектива.
      const depth = THREE.MathUtils.clamp(z / START_Z, 0, 1);
      const tint = depth > 0.55 ? '#e9f0f5' : depth > 0.3 ? '#f5f9fb' : '#ffffff';

      list.push({
        position: [x, y, z],
        width: w,
        height: w * (0.5 + rand() * 0.22),
        mirrored: rand() > 0.5,
        opacity: 0.82 + rand() * 0.18,
        drift: 0.08 + rand() * 0.22,
        phase: rand() * Math.PI * 2,
        variant: i % 7 === 0 ? 3 : i % 3,
        tint,
      });
    }

    // Дальние — первыми, чтобы сортировка прозрачности реже ошибалась.
    return list.sort((a, b) => b.position[2] - a.position[2]);
  }, [count]);

  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);

  useFrame(({ camera, clock }) => {
    const time = clock.getElapsedTime();

    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const sprite = sprites.current[i];
      const material = materials.current[i];
      if (!sprite || !material) continue;

      sprite.position.x =
        c.position[0] + Math.sin(time * c.drift + c.phase) * 1.8;
      sprite.position.y =
        c.position[1] + Math.cos(time * c.drift * 0.65 + c.phase) * 0.9;

      // Гасим только когда камера буквально внутри облака,
      // иначе спрайт срежется плоскостью near.
      const dist = camera.position.z - c.position[2];
      const passing = THREE.MathUtils.clamp(Math.abs(dist) / 9, 0, 1);

      // И подтягиваем из дымки те, что ещё очень далеко.
      const far = THREE.MathUtils.clamp((260 - Math.abs(dist)) / 90, 0, 1);

      material.opacity = c.opacity * passing * far;
    }
  });

  return (
    <group>
      {clouds.map((c, i) => (
        <sprite
          key={i}
          position={c.position}
          scale={[c.mirrored ? -c.width : c.width, c.height, 1]}
          ref={(el) => {
            sprites.current[i] = el;
          }}
        >
          <spriteMaterial
            map={textures[c.variant]}
            color={c.tint}
            transparent
            depthWrite={false}
            depthTest={false}
            opacity={c.opacity}
            ref={(el) => {
              materials.current[i] = el as THREE.SpriteMaterial | null;
            }}
          />
        </sprite>
      ))}
    </group>
  );
}

/* ---------------------------------------------------------------------- */
/* Пролёт камеры                                                           */
/* ---------------------------------------------------------------------- */

function FlyThrough({
  onArrive,
  instant,
  skipRef,
}: {
  onArrive: () => void;
  instant: boolean;
  skipRef: React.MutableRefObject<boolean>;
}) {
  const progress = useRef(instant ? 1 : 0);
  const arrived = useRef(false);
  const arriveRef = useRef(onArrive);
  arriveRef.current = onArrive;

  useFrame(({ camera, clock }, delta) => {
    const perspective = camera as THREE.PerspectiveCamera;
    const time = clock.getElapsedTime();

    if (progress.current < 1) {
      // Тап во время полёта не обрывает его, а ускоряет —
      // так человек всё равно видит, как раздвигаются облака.
      const speed = skipRef.current ? 5 : 1;
      progress.current = Math.min(
        progress.current + (delta * speed) / FLY_DURATION,
        1,
      );
    }

    const p = progress.current;
    const eased = 1 - Math.pow(1 - p, 3);

    camera.position.z = START_Z + (END_Z - START_Z) * eased;
    camera.position.x = Math.sin(time * 0.16) * (0.5 + (1 - eased) * 2.6);
    camera.position.y = 1.1 + Math.sin(time * 0.21) * 0.34 + (1 - eased) * 3.4;

    const fov = START_FOV + (END_FOV - START_FOV) * eased;
    if (Math.abs(perspective.fov - fov) > 0.01) {
      perspective.fov = fov;
      perspective.updateProjectionMatrix();
    }

    camera.lookAt(0, 1.1, camera.position.z - 20);

    if (!arrived.current && p >= 1) {
      arrived.current = true;
      arriveRef.current();
    }
  });

  return null;
}

/* ---------------------------------------------------------------------- */
/* Splash                                                                  */
/* ---------------------------------------------------------------------- */

export default function SplashScreen({ onEnter }: { onEnter: () => void }) {
  const reduced = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const cloudCount = useMemo(() => {
    if (typeof window === 'undefined') return 34;
    return window.innerWidth < 768 ? 26 : 44;
  }, []);

  const [ready, setReady] = useState(reduced);
  const [leaving, setLeaving] = useState(false);
  const skipRef = useRef(false);

  // Подстраховка: если кадры не идут, показать имена всё равно.
  useEffect(() => {
    const timer = window.setTimeout(
      () => setReady(true),
      (FLY_DURATION + 2) * 1000,
    );
    return () => window.clearTimeout(timer);
  }, []);

  /**
   * Обработчик обязан быть синхронным: play() внутри setTimeout
   * теряет пользовательский жест, и браузер откажет в автоплее.
   */
  const handleTap = () => {
    if (leaving) return;

    void startWeddingAudio();

    if (!ready) {
      skipRef.current = true;
      return;
    }

    setLeaving(true);
    window.setTimeout(onEnter, 700);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Шақыруды ашу"
      onClick={handleTap}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleTap();
        }
      }}
      className={`fixed inset-0 z-50 cursor-pointer select-none overflow-hidden outline-none transition-opacity duration-[700ms] ease-out ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'linear-gradient(180deg, #a8c2d4 0%, #c7d9e4 30%, #e4eef3 62%, #f8fbfc 86%, #ffffff 100%)',
      }}
    >
      <style>{`
        @keyframes splashRise {
          from { opacity: 0; transform: translateY(26px); filter: blur(6px); }
          to   { opacity: 1; transform: translateY(0); filter: blur(0); }
        }
        @keyframes splashFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes splashDraw { from { stroke-dashoffset: 900 } to { stroke-dashoffset: 0 } }
        @keyframes splashPulse {
          0%, 100% { opacity: .25; transform: scale(1) rotate(45deg) }
          50%      { opacity: .8;  transform: scale(1.25) rotate(45deg) }
        }
        .splash-rise { animation: splashRise 1.3s cubic-bezier(.2,.7,.3,1) both }
        .splash-fade { animation: splashFade 1.6s ease both }
        .splash-draw { stroke-dasharray: 900; animation: splashDraw 2.6s ease-out .4s both }
        .splash-pulse { animation: splashPulse 2.6s ease-in-out infinite }
        @media (prefers-reduced-motion: reduce) {
          .splash-rise, .splash-fade, .splash-draw, .splash-pulse {
            animation: none;
            stroke-dashoffset: 0;
            opacity: 1;
            filter: none;
            transform: none;
          }
        }
      `}</style>

      <Canvas
        className="absolute inset-0"
        camera={{ fov: START_FOV, near: 0.1, far: 700, position: [0, 4, START_Z] }}
        dpr={[1, 1.6]}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        performance={{ min: 0.5 }}
      >
        <ambientLight intensity={1} />
        <CloudField count={cloudCount} />
        <FlyThrough
          instant={reduced}
          skipRef={skipRef}
          onArrive={() => setReady(true)}
        />
      </Canvas>

      {/* Смягчение краёв */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#a8c2d4] via-[#a8c2d4]/50 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-white via-white/75 to-transparent" />

      {/* Тонкая рамка */}
      <div
        className={`pointer-events-none absolute inset-5 border transition-opacity duration-1000 sm:inset-8 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ borderColor: 'rgba(63,77,82,0.2)' }}
      />

      {/* Имена */}
      {ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
          <div className="flex w-full max-w-xl flex-col items-center text-center">
            <div className="splash-fade flex items-center gap-3">
              <span className="h-px w-10 bg-[#3f4d52]/35" />
              <span className="h-1.5 w-1.5 rotate-45 border border-[#3f4d52]/60" />
              <span className="h-px w-10 bg-[#3f4d52]/35" />
            </div>

            <div className="relative mt-8 w-full">
              <svg
                viewBox="0 0 460 220"
                preserveAspectRatio="none"
                fill="none"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[190%] w-[110%] max-w-none -translate-x-1/2 -translate-y-1/2 text-[#3f4d52]/20 sm:w-[92%]"
              >
                <path
                  d="M30 216 L30 116 A200 116 0 0 1 430 116 L430 216"
                  stroke="currentColor"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                  className="splash-draw"
                />
              </svg>

              <h1 className="splash-rise relative font-kz-2 text-7xl leading-[1.15] text-[#2b3235] sm:text-5xl md:text-[3.4rem]">
                {GROOM_NAME}
              </h1>

              <h1
                className="splash-rise relative font-kz-3 text-4xl leading-[1.15] text-slate-500 sm:text-5xl md:text-[3.4rem]"
                style={{ animationDelay: '.18s' }}
              >
                &
              </h1>

              <h1
                className="splash-rise relative font-kz-2 text-7xl leading-[1.15] text-[#2b3235] sm:text-5xl md:text-[3.4rem]"
                style={{ animationDelay: '.36s' }}
              >
                {`${BRIDE_NAME}`}
              </h1>

            </div>

            {/* Приглашение к тапу — без текста, только пульсирующий ромб */}
            <div
              className="splash-fade mt-14 flex flex-col items-center gap-3"
              style={{ animationDelay: '1.1s' }}
            >
              <span className="splash-pulse block h-2 w-2 border border-[#3f4d52]" />
              <span className="h-8 w-px bg-gradient-to-b from-[#3f4d52]/30 to-transparent" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}