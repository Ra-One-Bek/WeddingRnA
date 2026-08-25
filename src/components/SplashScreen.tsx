// components/SplashScreen.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export type SplashChoice = 'classic' | 'immersive';

const GROOM_NAME = 'Рауанбек';
const BRIDE_NAME = 'Аруна';

const FLY_DURATION = 4.2;
const START_Z = 135;
const END_Z = 0;
const START_FOV = 82;
const END_FOV = 56;

/* ---------------------------------------------------------------------- */
/* Текстура облака                                                         */
/* ---------------------------------------------------------------------- */

function makeCloudTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.Texture();

  const puffs = [
    [0.5, 0.56, 0.3],
    [0.32, 0.6, 0.22],
    [0.68, 0.6, 0.22],
    [0.42, 0.45, 0.2],
    [0.6, 0.46, 0.19],
    [0.22, 0.66, 0.15],
    [0.78, 0.66, 0.15],
    [0.5, 0.38, 0.14],
  ];

  for (const [px, py, pr] of puffs) {
    const x = px * size;
    const y = py * size;
    const r = pr * size;
    const g = ctx.createRadialGradient(x, y - r * 0.25, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.55, 'rgba(246,249,251,0.34)');
    g.addColorStop(1, 'rgba(214,225,232,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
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
  baseOpacity: number;
  drift: number;
  phase: number;
}

function CloudField({ count = 34 }: { count?: number }) {
  const texture = useMemo(() => makeCloudTexture(), []);
  const materials = useRef<(THREE.SpriteMaterial | null)[]>([]);
  const sprites = useRef<(THREE.Sprite | null)[]>([]);

  const clouds = useMemo<CloudItem[]>(() => {
    const list: CloudItem[] = [];
    for (let i = 0; i < count; i++) {
      // часть облаков ставим прямо в коридор пролёта
      const inCorridor = i % 3 === 0;
      const x = inCorridor
        ? THREE.MathUtils.randFloatSpread(9)
        : THREE.MathUtils.randFloatSpread(56);
      const y = inCorridor
        ? THREE.MathUtils.randFloat(-5, 6)
        : THREE.MathUtils.randFloat(-16, 18);
      const z = THREE.MathUtils.randFloat(-45, START_Z + 10);
      const w = THREE.MathUtils.randFloat(14, 40);

      list.push({
        position: [x, y, z],
        width: w,
        height: w * THREE.MathUtils.randFloat(0.42, 0.66),
        mirrored: Math.random() > 0.5,
        baseOpacity: THREE.MathUtils.randFloat(0.42, 0.9),
        drift: THREE.MathUtils.randFloat(0.12, 0.4),
        phase: Math.random() * Math.PI * 2,
      });
    }
    return list;
  }, [count]);

  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(({ camera, clock }) => {
    const time = clock.getElapsedTime();

    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const sprite = sprites.current[i];
      const material = materials.current[i];
      if (!sprite || !material) continue;

      sprite.position.x = c.position[0] + Math.sin(time * c.drift + c.phase) * 1.4;
      sprite.position.y = c.position[1] + Math.cos(time * c.drift * 0.7 + c.phase) * 0.7;

      // растворяем облако, когда камера сквозь него проходит
      const dist = camera.position.z - c.position[2];
      const near = THREE.MathUtils.clamp(Math.abs(dist) / 14, 0, 1);
      material.opacity = c.baseOpacity * near;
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
            map={texture}
            transparent
            depthWrite={false}
            opacity={c.baseOpacity}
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
}: {
  onArrive: () => void;
  instant: boolean;
}) {
  const progress = useRef(instant ? 1 : 0);
  const arrived = useRef(false);
  const arriveRef = useRef(onArrive);
  arriveRef.current = onArrive;

  useFrame(({ camera, clock }, delta) => {
    const perspective = camera as THREE.PerspectiveCamera;
    const time = clock.getElapsedTime();

    if (progress.current < 1) {
      progress.current = Math.min(progress.current + delta / FLY_DURATION, 1);
    }

    const p = progress.current;
    const eased = 1 - Math.pow(1 - p, 3);

    camera.position.z = START_Z + (END_Z - START_Z) * eased;
    camera.position.x = Math.sin(time * 0.16) * (0.5 + (1 - eased) * 2.4);
    camera.position.y = 1.1 + Math.sin(time * 0.21) * 0.32 + (1 - eased) * 3.2;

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

export default function SplashScreen({
  onChoose,
}: {
  onChoose: (choice: SplashChoice) => void;
}) {
  const reduced = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const [ready, setReady] = useState(reduced);
  const [leaving, setLeaving] = useState(false);

  // подстраховка: если кадры не идут, показать UI всё равно
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), (FLY_DURATION + 1.5) * 1000);
    return () => window.clearTimeout(timer);
  }, []);

  const handleChoose = (choice: SplashChoice) => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => onChoose(choice), 620);
  };

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden transition-opacity duration-[600ms] ease-out ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'linear-gradient(180deg, #cfdae1 0%, #e6edf1 42%, #f7fafb 74%, #ffffff 100%)',
      }}
    >
      <style>{`
        @keyframes splashRise {
          from { opacity: 0; transform: translateY(22px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes splashFade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes splashDraw {
          from { stroke-dashoffset: 900; }
          to   { stroke-dashoffset: 0; }
        }
        .splash-rise { animation: splashRise .95s cubic-bezier(.2,.7,.3,1) both; }
        .splash-fade { animation: splashFade 1.2s ease both; }
        .splash-draw { stroke-dasharray: 900; animation: splashDraw 2.2s ease-out .3s both; }
        @media (prefers-reduced-motion: reduce) {
          .splash-rise, .splash-fade, .splash-draw {
            animation: none;
            stroke-dashoffset: 0;
          }
        }
      `}</style>

      <Canvas
        className="absolute inset-0"
        camera={{ fov: START_FOV, near: 0.1, far: 600, position: [0, 4, START_Z] }}
        dpr={[1, 1.6]}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        performance={{ min: 0.5 }}
      >
        <ambientLight intensity={1} />
        <CloudField />
        <FlyThrough instant={reduced} onArrive={() => setReady(true)} />
      </Canvas>

      {/* Смягчение краёв */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#cfdae1] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-white via-white/70 to-transparent" />

      {/* Тонкая рамка */}
      <div
        className={`pointer-events-none absolute inset-5 border transition-opacity duration-1000 sm:inset-8 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ borderColor: 'rgba(63,77,82,0.22)' }}
      />

      {/* Подсказка во время пролёта */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-10 flex justify-center transition-opacity duration-700 ${
          ready ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <span className="font-cormorant text-[10px] uppercase tracking-[0.42em] text-[#5c686d]/70 sm:text-xs">
          Дайындалуда
        </span>
      </div>

      {/* Контент */}
      {ready && (
        <div className="absolute inset-0 flex items-center justify-center px-6">
          <div className="flex w-full max-w-xl flex-col items-center text-center">
            <div className="splash-fade flex items-center gap-3">
              <span className="h-px w-10 bg-[#3f4d52]/35" />
              <span className="h-1.5 w-1.5 rotate-45 border border-[#3f4d52]/60" />
              <span className="h-px w-10 bg-[#3f4d52]/35" />
            </div>

            <div className="relative mt-7 w-full">
              <svg
                viewBox="0 0 460 220"
                preserveAspectRatio="none"
                fill="none"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[190%] w-[110%] max-w-none -translate-x-1/2 -translate-y-1/2 text-[#3f4d52]/22 sm:w-[92%]"
              >
                <path
                  d="M30 216 L30 116 A200 116 0 0 1 430 116 L430 216"
                  stroke="currentColor"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                  className="splash-draw"
                />
              </svg>

              <h1 className="splash-rise relative font-kz-2 text-4xl leading-[1.15] text-[#2b3235] sm:text-5xl md:text-[3.4rem]">
                {`${GROOM_NAME}`}
              </h1>
              <h1 className="splash-rise relative font-kz-3 text-4xl leading-[1.15] text-slate-500 sm:text-5xl md:text-[3.4rem]">
                пен             
              </h1>
              <h1 className="splash-rise relative font-kz-2 text-4xl leading-[1.15] text-[#2b3235] sm:text-5xl md:text-[3.4rem]">
                {`${BRIDE_NAME}ның`}
              </h1>
              <h1 className="splash-rise relative font-kz-2 text-4xl leading-[1.15] text-slate-500 sm:text-5xl md:text-[3.4rem]">
                тойына
              </h1>
            </div>

            <p
              className="splash-rise mt-6 max-w-md font-cormorant text-sm leading-relaxed tracking-[0.06em] text-[#5c686d] sm:text-base"
              style={{ animationDelay: '.12s' }}
            >
              Шақыру билетін ашу үшін батырманы басыңыз
            </p>

            <div
              className="splash-rise mt-11 flex w-full max-w-sm flex-col gap-4"
              style={{ animationDelay: '.24s' }}
            >
              <button
                type="button"
                onClick={() => handleChoose('classic')}
                className="group relative w-full border border-[#3f4d52] bg-[#3f4d52] px-6 py-4 font-cormorant text-[11px] uppercase tracking-[0.26em] text-white transition-all duration-300 hover:bg-[#33403f] active:scale-[.985] sm:text-xs sm:tracking-[0.3em]"
              >
                Шақыру билетін ашу
              </button>

              <button
                type="button"
                onClick={() => handleChoose('immersive')}
                className="group relative w-full border border-[#3f4d52]/55 bg-white/55 px-6 py-4 font-cormorant text-[11px] uppercase tracking-[0.26em] text-[#2b3235] backdrop-blur-sm transition-all duration-300 hover:border-[#3f4d52] hover:bg-white active:scale-[.985] sm:text-xs sm:tracking-[0.3em]"
              >
                <span className="flex items-center justify-center gap-2.5">
                  Шақыру билетін
                  <span className="border border-[#3f4d52]/45 px-1.5 py-0.5 text-[9px] leading-none tracking-[0.12em] text-[#3f4d52]">
                    3D
                  </span>
                  түрінде ашу
                </span>
              </button>
            </div>

            <div
              className="splash-fade mt-10 flex items-center gap-3"
              style={{ animationDelay: '.4s' }}
            >
              <span className="h-px w-8 bg-[#3f4d52]/25" />
              <span className="font-cormorant text-[9px] uppercase tracking-[0.34em] text-[#5c686d]/60">
                26.09.2026
              </span>
              <span className="h-px w-8 bg-[#3f4d52]/25" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}