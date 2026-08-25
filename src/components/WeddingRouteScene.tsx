// components/WeddingRouteScene.tsx
import React, {
  Suspense,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/* ---------------------------------------------------------------------- */
/* Config                                                                  */
/* ---------------------------------------------------------------------- */

const ROUTE_LENGTH_VH = 660;

const SKY_SCENE_PATH = '/models/sky_scene.glb';
const BRIDE_MODEL_PATH = '/models/wedding_cake_-_traditional_2.glb';

/**
 * FONT_SCRIPT — рукописный, только для имён и цифр (базовая кириллица).
 *   В нём НЕТ казахских ә ғ қ ң ө ұ ү һ і — не ставь его на казахский текст.
 * FONT_DISPLAY / FONT_BODY — PT Serif, полная поддержка казахского.
 * Для продакшена лучше скачать .ttf в /public/fonts и заменить ссылки.
 */
const FONT_SCRIPT =
  'https://raw.githubusercontent.com/google/fonts/main/ofl/marckscript/MarckScript-Regular.ttf';
const FONT_DISPLAY =
  'https://raw.githubusercontent.com/google/fonts/main/ofl/ptserif/PT_Serif-Web-Bold.ttf';
const FONT_BODY =
  'https://raw.githubusercontent.com/google/fonts/main/ofl/ptserif/PT_Serif-Web-Regular.ttf';
const FONT_ITALIC =
  'https://raw.githubusercontent.com/google/fonts/main/ofl/ptserif/PT_Serif-Web-Italic.ttf';

const GROOM_NAME = 'Рауанбек';
const BRIDE_NAME = 'Аруна';

const WEDDING = {
  dateShort: '26.09.2026',
  date: '26 қыркүйек 2026',
  time: '18:00',
  venue: '«Алтын ғасыр» мейрамханасы',
  address: 'Ақтау қ., ​Микрорайон Шыгыс 2, 214',
};

const GOLD = '#c9a227';
const GOLD_SOFT = '#ddc274';
const MARBLE = '#f6f3ee';
const IVORY = '#eae4d8';
const INK = '#2a2622';
const MUTED = '#5f574d';
const DOVE = '#aeb7c2';

const DEBUG_ROUTE = false;

const DEFAULT_LEAD = 0.05;
const TARGET_H_FOV_DEG = 66;

/** Если модель невесты стоит спиной — поставь Math.PI. */
const BRIDE_ROTATION_Y = 0;

/* ---------------------------------------------------------------------- */
/* Route curve                                                             */
/* ---------------------------------------------------------------------- */

const ROUTE_POINTS = [
  new THREE.Vector3(0, 1.8, 30),
  new THREE.Vector3(0, 1.8, 8),
  new THREE.Vector3(-6, 2.4, -10),
  new THREE.Vector3(5, 2.8, -26),
  new THREE.Vector3(-6, 2.2, -42),
  new THREE.Vector3(3, 2.6, -58),
  new THREE.Vector3(0, 2.3, -76),
];

const ROUTE_CURVE = new THREE.CatmullRomCurve3(
  ROUTE_POINTS,
  false,
  'catmullrom',
  0.5,
);

const GATE_T = 0.165;
const GATE_COLUMN_HEIGHT = 12;
const GROUND_DROP = 2.5;

function getRouteFrame(t: number) {
  const clamped = THREE.MathUtils.clamp(t, 0, 1);
  const point = ROUTE_CURVE.getPointAt(clamped);
  const tangent = ROUTE_CURVE.getTangentAt(clamped).normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(tangent, worldUp).normalize();
  return { point, tangent, right };
}

function applyOpacity(object: THREE.Object3D, value: number) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    const mat = mesh.material as
      | (THREE.Material & { opacity?: number })
      | (THREE.Material & { opacity?: number })[]
      | undefined;
    if (!mat) return;
    const materials = Array.isArray(mat) ? mat : [mat];
    materials.forEach((m) => {
      m.transparent = true;
      m.depthWrite = value > 0.95;
      m.opacity = value;
    });
  });
}

/* ---------------------------------------------------------------------- */
/* Waypoints                                                               */
/* ---------------------------------------------------------------------- */

type Side = 'left' | 'right' | 'center';

interface WaypointConfig {
  id: string;
  t: number;
  side: Side;
  offset?: number;
  forward?: number;
  yOffset?: number;
  focusYOffset?: number;
  lead?: number;
  fadeIn?: number;
  hold?: number;
  fadeOut?: number;
  focusRange?: number;
  billboard?: boolean;
}

const WAYPOINTS: WaypointConfig[] = [
  { id: 'welcome', t: 0.30, side: 'left',   offset: 3.2, yOffset: 0.6,  fadeIn: 0.065, hold: 0.022, fadeOut: 0.035 },
  { id: 'groom',   t: 0.41, side: 'left',   offset: 3.0, yOffset: 0.5,  fadeIn: 0.065, hold: 0.040, fadeOut: 0.040 },
  { id: 'and',     t: 0.465, side: 'center', offset: 0,  yOffset: -1.3, fadeIn: 0.045, hold: 0.050, fadeOut: 0.040 },
  { id: 'bride',   t: 0.52, side: 'right',  offset: 3.0, yOffset: 0.5,  fadeIn: 0.065, hold: 0.040, fadeOut: 0.035 },
  { id: 'arch',    t: 0.63, side: 'center', offset: 0,   yOffset: -0.6, lead: 0.02, fadeIn: 0.085, hold: 0.030, fadeOut: 0.055, billboard: false },
  { id: 'date',    t: 0.74, side: 'left',   offset: 3.2, yOffset: 0.4,  fadeIn: 0.060, hold: 0.022, fadeOut: 0.032 },
  { id: 'venue',   t: 0.83, side: 'right',  offset: 3.2, yOffset: 0.4,  fadeIn: 0.060, hold: 0.022, fadeOut: 0.032 },
  { id: 'invite',  t: 0.91, side: 'center', offset: 0,   yOffset: 0.4,  fadeIn: 0.055, hold: 0.020, fadeOut: 0.030 },
  {
    id: 'finale',
    t: 1.0,
    side: 'center',
    offset: 0,
    forward: 9,
    yOffset: -2.4,
    focusYOffset: 4.4,
    lead: 0.055,
    fadeIn: 0.075,
    hold: 0.08,
    fadeOut: 0.04,
    billboard: false,
  },
];

function getViewT(config: WaypointConfig, leadScale: number) {
  return THREE.MathUtils.clamp(
    config.t - (config.lead ?? DEFAULT_LEAD) * leadScale,
    0,
    1,
  );
}

function getWaypointPosition(config: WaypointConfig, offsetScale: number) {
  const { point, right, tangent } = getRouteFrame(config.t);
  const sideSign = config.side === 'left' ? -1 : config.side === 'right' ? 1 : 0;
  const p = point.clone();
  p.addScaledVector(right, sideSign * (config.offset ?? 0) * offsetScale);
  p.addScaledVector(tangent, config.forward ?? 0);
  p.y += config.yOffset ?? 0;
  return p;
}

/* ---------------------------------------------------------------------- */
/* Scroll context                                                          */
/* ---------------------------------------------------------------------- */

type ScrollState = { target: number; smooth: number };

const defaultScrollRef: React.MutableRefObject<ScrollState> = {
  current: { target: 0, smooth: 0 },
};

const ScrollContext = createContext(defaultScrollRef);
const useScrollRef = () => useContext(ScrollContext);

function ScrollDriver() {
  const scrollRef = useScrollRef();
  useFrame((_, delta) => {
    const state = scrollRef.current;
    state.smooth = THREE.MathUtils.damp(state.smooth, state.target, 9, delta);
  });
  return null;
}

/* ---------------------------------------------------------------------- */
/* Responsive context                                                      */
/* ---------------------------------------------------------------------- */

interface ResponsiveValue {
  isMobile: boolean;
  offsetScale: number;
  contentScale: number;
  leadScale: number;
  focusStrength: number;
  gateSpread: number;
  finaleScale: number;
  brideHeight: number;
}

const ResponsiveContext = createContext<ResponsiveValue>({
  isMobile: false,
  offsetScale: 1,
  contentScale: 1.05,
  leadScale: 1,
  focusStrength: 0.84,
  gateSpread: 8.5,
  finaleScale: 1,
  brideHeight: 4.6,
});

const useResponsive = () => useContext(ResponsiveContext);

function ResponsiveProvider({ children }: { children: React.ReactNode }) {
  const width = useThree((state) => state.size.width);

  const value = useMemo<ResponsiveValue>(() => {
    const isMobile = width < 768;
    const isTablet = width >= 768 && width < 1100;

    return {
      isMobile,
      offsetScale: isMobile ? 0.58 : isTablet ? 0.8 : 1,
      contentScale: isMobile ? 0.82 : isTablet ? 0.95 : 1.05,
      leadScale: isMobile ? 1.4 : isTablet ? 1.15 : 1,
      focusStrength: isMobile ? 0.94 : 0.84,
      gateSpread: isMobile ? 5.2 : isTablet ? 6.8 : 8.5,
      finaleScale: isMobile ? 0.72 : isTablet ? 0.88 : 1,
      brideHeight: isMobile ? 4.2 : 4.7,
    };
  }, [width]);

  return (
    <ResponsiveContext.Provider value={value}>
      {children}
    </ResponsiveContext.Provider>
  );
}

function AdaptiveCamera() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);

  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    if (!perspective.isPerspectiveCamera) return;

    const aspect = size.width / Math.max(size.height, 1);
    const targetH = THREE.MathUtils.degToRad(TARGET_H_FOV_DEG);
    const vFovRad = 2 * Math.atan(Math.tan(targetH / 2) / aspect);

    perspective.fov = THREE.MathUtils.clamp(
      THREE.MathUtils.radToDeg(vFovRad),
      50,
      80,
    );
    perspective.aspect = aspect;
    perspective.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  return null;
}

/* ---------------------------------------------------------------------- */
/* Debug                                                                   */
/* ---------------------------------------------------------------------- */

function DebugRoute() {
  const points = useMemo(() => ROUTE_CURVE.getPoints(150), []);
  if (!DEBUG_ROUTE) return null;

  return (
    <group>
      <line>
        <bufferGeometry
          attach="geometry"
          onUpdate={(geometry) => geometry.setFromPoints(points)}
        />
        <lineBasicMaterial attach="material" color="#ff2d55" />
      </line>
      {ROUTE_POINTS.map((point, index) => (
        <mesh key={index} position={point}>
          <sphereGeometry args={[0.3, 12, 12]} />
          <meshBasicMaterial color={index === 0 ? '#00ff66' : '#ff2d55'} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------------------------------------------------------------------- */
/* Camera rig                                                              */
/* ---------------------------------------------------------------------- */

function CameraRig() {
  const scrollRef = useScrollRef();
  const { offsetScale, leadScale, focusStrength } = useResponsive();

  const currentPosition = useRef(ROUTE_CURVE.getPointAt(0));
  const currentLookAt = useRef(ROUTE_CURVE.getPointAt(0.03));

  const focusPoints = useMemo(
    () =>
      WAYPOINTS.map((wp) => {
        const p = getWaypointPosition(wp, offsetScale);
        p.y += wp.focusYOffset ?? 0;
        return {
          position: p,
          viewT: getViewT(wp, leadScale),
          range: wp.focusRange ?? (wp.fadeIn ?? 0.06) * 1.1,
        };
      }),
    [offsetScale, leadScale],
  );

  const accumulator = useMemo(() => new THREE.Vector3(), []);
  const targetLookAt = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera }, delta) => {
    const progress = THREE.MathUtils.clamp(scrollRef.current.smooth, 0, 1);

    const targetPosition = ROUTE_CURVE.getPointAt(progress);
    targetLookAt.copy(ROUTE_CURVE.getPointAt(Math.min(progress + 0.03, 1)));

    accumulator.set(0, 0, 0);
    let totalWeight = 0;

    for (let i = 0; i < focusPoints.length; i++) {
      const fp = focusPoints[i];
      const distance = Math.abs(progress - fp.viewT);
      const raw = THREE.MathUtils.clamp(1 - distance / fp.range, 0, 1);
      if (raw <= 0) continue;
      const eased = raw * raw * (3 - 2 * raw);
      accumulator.addScaledVector(fp.position, eased);
      totalWeight += eased;
    }

    if (totalWeight > 0.001) {
      accumulator.divideScalar(totalWeight);
      targetLookAt.lerp(accumulator, Math.min(totalWeight, 1) * focusStrength);
    }

    currentPosition.current.lerp(targetPosition, 1 - Math.exp(-7 * delta));
    currentLookAt.current.lerp(targetLookAt, 1 - Math.exp(-4.5 * delta));

    camera.position.copy(currentPosition.current);
    camera.lookAt(currentLookAt.current);
  });

  return null;
}

/* ---------------------------------------------------------------------- */
/* Waypoint wrapper                                                        */
/* ---------------------------------------------------------------------- */

function RouteWaypoint({
  config,
  children,
}: {
  config: WaypointConfig;
  children: React.ReactNode;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const scrollRef = useScrollRef();
  const { offsetScale, leadScale, contentScale } = useResponsive();

  const position = useMemo(
    () => getWaypointPosition(config, offsetScale),
    [config, offsetScale],
  );

  const viewT = useMemo(() => getViewT(config, leadScale), [config, leadScale]);

  const facingRotationY = useMemo(() => {
    const { tangent } = getRouteFrame(config.t);
    return Math.atan2(-tangent.x, -tangent.z);
  }, [config]);

  useFrame(({ camera }) => {
    const group = groupRef.current;
    if (!group) return;

    const fadeIn = config.fadeIn ?? 0.065;
    const hold = config.hold ?? 0.02;
    const fadeOut = config.fadeOut ?? 0.035;

    const d = scrollRef.current.smooth - viewT;

    let raw: number;
    if (d < -fadeIn - hold) raw = 0;
    else if (d < -hold) raw = (d + fadeIn + hold) / fadeIn;
    else if (d <= hold) raw = 1;
    else if (d < hold + fadeOut) raw = 1 - (d - hold) / fadeOut;
    else raw = 0;

    const eased = raw * raw * (3 - 2 * raw);

    group.visible = eased > 0.01;
    if (!group.visible) return;

    applyOpacity(group, eased);
    group.scale.setScalar((0.93 + eased * 0.07) * contentScale);

    if (config.billboard === false) {
      group.rotation.set(0, facingRotationY, 0);
    } else {
      group.lookAt(camera.position);
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {children}
    </group>
  );
}

/* ---------------------------------------------------------------------- */
/* Текстовый стек                                                          */
/* ---------------------------------------------------------------------- */

interface StackItem {
  key: string;
  text: string;
  size: number;
  color?: string;
  font?: string;
  letterSpacing?: number;
  gapAfter?: number;
}

function MeasuredText({
  item,
  maxWidth,
  y,
  z,
  onMeasure,
}: {
  item: StackItem;
  maxWidth: number;
  y: number;
  z: number;
  onMeasure: (key: string, height: number) => void;
}) {
  return (
    <Text
      position={[0, y, z]}
      fontSize={item.size}
      color={item.color ?? INK}
      font={item.font ?? FONT_BODY}
      anchorX="center"
      anchorY="middle"
      maxWidth={maxWidth}
      textAlign="center"
      lineHeight={1.4}
      letterSpacing={item.letterSpacing ?? 0.012}
      onSync={(troika: any) => {
        const bounds = troika?.textRenderInfo?.blockBounds;
        if (!bounds) return;
        onMeasure(item.key, Math.abs(bounds[3] - bounds[1]));
      }}
    >
      {item.text}
    </Text>
  );
}

function TextStack({
  items,
  maxWidth,
  gap = 0.3,
  z = 0.04,
  onHeight,
}: {
  items: StackItem[];
  maxWidth: number;
  gap?: number;
  z?: number;
  onHeight?: (height: number) => void;
}) {
  const [heights, setHeights] = useState<Record<string, number>>({});

  const handleMeasure = React.useCallback((key: string, value: number) => {
    setHeights((prev) =>
      Math.abs((prev[key] ?? -1) - value) < 0.004 ? prev : { ...prev, [key]: value },
    );
  }, []);

  const layout = useMemo(() => {
    const measured = items.map((it) => ({
      item: it,
      h: heights[it.key] ?? it.size * 1.45,
      gapAfter: it.gapAfter ?? gap,
    }));

    const total = measured.reduce(
      (sum, m, i) => sum + m.h + (i < measured.length - 1 ? m.gapAfter : 0),
      0,
    );

    let cursor = total / 2;
    const placed = measured.map((m) => {
      const y = cursor - m.h / 2;
      cursor -= m.h + m.gapAfter;
      return { item: m.item, y };
    });

    return { placed, total };
  }, [items, heights, gap]);

  const onHeightRef = useRef(onHeight);
  onHeightRef.current = onHeight;

  useEffect(() => {
    onHeightRef.current?.(layout.total);
  }, [layout.total]);

  return (
    <group>
      {layout.placed.map(({ item, y }) => (
        <MeasuredText
          key={item.key}
          item={item}
          maxWidth={maxWidth}
          y={y}
          z={z}
          onMeasure={handleMeasure}
        />
      ))}
    </group>
  );
}

/* ---------------------------------------------------------------------- */
/* Плашка                                                                  */
/* ---------------------------------------------------------------------- */

function Plaque({
  items,
  width = 4.4,
  minHeight = 2.2,
  padding = 0.62,
  gap = 0.3,
}: {
  items: StackItem[];
  width?: number;
  minHeight?: number;
  padding?: number;
  gap?: number;
}) {
  const { isMobile } = useResponsive();
  const w = isMobile ? width * 0.94 : width;

  const [contentHeight, setContentHeight] = useState(minHeight - padding * 2);

  const handleHeight = React.useCallback((value: number) => {
    setContentHeight((prev) => (Math.abs(prev - value) < 0.004 ? prev : value));
  }, []);

  const h = Math.max(minHeight, contentHeight + padding * 2);
  const frame = 0.035;
  const inset = 0.2;

  return (
    <group>
      <mesh position={[0, 0, -0.05]}>
        <planeGeometry args={[w + 0.16, h + 0.16]} />
        <meshStandardMaterial
          color={IVORY}
          transparent
          opacity={0.55}
          roughness={1}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={0.93}
          roughness={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>

      {[h / 2 - inset, -h / 2 + inset].map((y, i) => (
        <mesh key={`h-${i}`} position={[0, y, 0]}>
          <planeGeometry args={[w - inset * 2, frame]} />
          <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.4} />
        </mesh>
      ))}

      {[-w / 2 + inset, w / 2 - inset].map((x, i) => (
        <mesh key={`v-${i}`} position={[x, 0, 0]}>
          <planeGeometry args={[frame, h - inset * 2]} />
          <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.4} />
        </mesh>
      ))}

      <TextStack
        items={items}
        maxWidth={w - padding * 2}
        gap={gap}
        onHeight={handleHeight}
      />
    </group>
  );
}

/* ---------------------------------------------------------------------- */
/* Колонны и ворота                                                        */
/* ---------------------------------------------------------------------- */

function MarbleColumn({ height = GATE_COLUMN_HEIGHT }: { height?: number }) {
  return (
    <group>
      <mesh position={[0, 0.32, 0]}>
        <boxGeometry args={[2.3, 0.64, 2.3]} />
        <meshStandardMaterial color={MARBLE} roughness={0.6} metalness={0.04} />
      </mesh>

      <mesh position={[0, 0.84, 0]}>
        <cylinderGeometry args={[0.84, 1.02, 0.4, 32]} />
        <meshStandardMaterial color={MARBLE} roughness={0.55} />
      </mesh>

      <mesh position={[0, height / 2 + 1.04, 0]}>
        <cylinderGeometry args={[0.6, 0.74, height, 36]} />
        <meshStandardMaterial color={MARBLE} roughness={0.45} metalness={0.06} />
      </mesh>

      <mesh position={[0, height + 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.66, 0.04, 10, 36]} />
        <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.28} />
      </mesh>

      <mesh position={[0, height + 1.24, 0]}>
        <cylinderGeometry args={[0.94, 0.64, 0.42, 32]} />
        <meshStandardMaterial color={MARBLE} roughness={0.5} />
      </mesh>

      <mesh position={[0, height + 1.62, 0]}>
        <boxGeometry args={[2.24, 0.32, 2.24]} />
        <meshStandardMaterial color={MARBLE} roughness={0.55} />
      </mesh>

      <mesh position={[0, height + 2.1, 0]}>
        <sphereGeometry args={[0.36, 20, 16]} />
        <meshStandardMaterial color={GOLD_SOFT} metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

function Garland({
  from,
  to,
  sag,
}: {
  from: THREE.Vector3;
  to: THREE.Vector3;
  sag: number;
}) {
  const geometry = useMemo(() => {
    const mid = from.clone().add(to).multiplyScalar(0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    return new THREE.TubeGeometry(curve, 36, 0.055, 8, false);
  }, [from, to, sag]);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.32} />
    </mesh>
  );
}

function ColumnGate({ t = GATE_T }: { t?: number }) {
  const { gateSpread } = useResponsive();

  const data = useMemo(() => {
    const { point, right, tangent } = getRouteFrame(t);
    const rotY = Math.atan2(tangent.x, tangent.z);
    const baseY = point.y - 2.9;
    const left = point.clone().addScaledVector(right, -gateSpread);
    const rightP = point.clone().addScaledVector(right, gateSpread);
    const top = baseY + GATE_COLUMN_HEIGHT + 1.62;

    return {
      rotY,
      left: new THREE.Vector3(left.x, baseY, left.z),
      right: new THREE.Vector3(rightP.x, baseY, rightP.z),
      topLeft: new THREE.Vector3(left.x, top, left.z),
      topRight: new THREE.Vector3(rightP.x, top, rightP.z),
    };
  }, [t, gateSpread]);

  return (
    <group>
      <group position={data.left} rotation={[0, data.rotY, 0]}>
        <MarbleColumn />
      </group>
      <group position={data.right} rotation={[0, data.rotY, 0]}>
        <MarbleColumn />
      </group>
      <Garland from={data.topLeft} to={data.topRight} sag={gateSpread * 0.42} />
    </group>
  );
}

/* ---------------------------------------------------------------------- */
/* Дорожка и свечи                                                         */
/* ---------------------------------------------------------------------- */

function AislePath({ width = 2.3 }: { width?: number }) {
  const geometry = useMemo(() => {
    const segments = 160;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const { point, right } = getRouteFrame(t);
      const y = point.y - GROUND_DROP;
      const a = point.clone().addScaledVector(right, -width);
      const b = point.clone().addScaledVector(right, width);
      positions.push(a.x, y, a.z, b.x, y, b.z);
      uvs.push(0, t, 1, t);
      if (i < segments) {
        const o = i * 2;
        indices.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, [width]);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color="#ffffff"
        transparent
        opacity={1}
        roughness={1}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

const CANDLE_STEM_GEOMETRY = new THREE.CylinderGeometry(0.035, 0.05, 1.5, 8);
const CANDLE_FLAME_GEOMETRY = new THREE.SphereGeometry(0.11, 10, 8);
const CANDLE_STEM_MATERIAL = new THREE.MeshStandardMaterial({
  color: GOLD,
  metalness: 0.8,
  roughness: 0.35,
});
const CANDLE_FLAME_MATERIAL = new THREE.MeshStandardMaterial({
  color: '#fff6dc',
  emissive: new THREE.Color(GOLD_SOFT),
  emissiveIntensity: 1.1,
  roughness: 0.5,
});

function AisleCandles({ count = 12 }: { count?: number }) {
  const { offsetScale } = useResponsive();

  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const t = 0.24 + (i / Math.max(count - 1, 1)) * 0.68;
        const { point, right } = getRouteFrame(t);
        const side = i % 2 === 0 ? -1 : 1;
        const p = point.clone().addScaledVector(right, side * 4.4 * offsetScale);
        p.y -= GROUND_DROP;
        return p;
      }),
    [count, offsetScale],
  );

  return (
    <group>
      {items.map((p, i) => (
        <group key={i} position={p}>
          <mesh
            geometry={CANDLE_STEM_GEOMETRY}
            material={CANDLE_STEM_MATERIAL}
            position={[0, 0.75, 0]}
          />
          <mesh
            geometry={CANDLE_FLAME_GEOMETRY}
            material={CANDLE_FLAME_MATERIAL}
            position={[0, 1.58, 0]}
          />
        </group>
      ))}
    </group>
  );
}

/* ---------------------------------------------------------------------- */
/* Белые птицы                                                             */
/* ---------------------------------------------------------------------- */

const WING_GEOMETRY = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [0, 0, 0, 1.15, 0.14, -0.3, 1.15, -0.04, 0.34],
      3,
    ),
  );
  g.computeVertexNormals();
  return g;
})();

const BODY_GEOMETRY = new THREE.SphereGeometry(0.13, 10, 8);

const BIRD_MATERIAL = new THREE.MeshStandardMaterial({
  color: DOVE,
  roughness: 0.85,
  metalness: 0,
  side: THREE.DoubleSide,
  flatShading: true,
});

function BirdFlock({
  count = 4,
  height = 15,
  z = -20,
  span = 120,
  speed = 3.4,
  seed = 0,
}: {
  count?: number;
  height?: number;
  z?: number;
  span?: number;
  speed?: number;
  seed?: number;
}) {
  const birds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        dx: -i * 2.6,
        dz: (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * 2.1,
        dy: i * 0.5,
        phase: seed + i * 1.7,
      })),
    [count, seed],
  );

  const groups = useRef<(THREE.Group | null)[]>([]);
  const leftWings = useRef<(THREE.Mesh | null)[]>([]);
  const rightWings = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    const travel = (time * speed + seed * 17) % span;

    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const g = groups.current[i];
      if (!g) continue;

      g.position.set(
        -span / 2 + travel + b.dx,
        height + b.dy + Math.sin(time * 0.55 + b.phase) * 0.8,
        z + b.dz,
      );

      const flap = Math.sin(time * 5.5 + b.phase) * 0.62;
      const l = leftWings.current[i];
      const r = rightWings.current[i];
      if (l) l.rotation.z = -flap;
      if (r) r.rotation.z = flap;
    }
  });

  return (
    <group>
      {birds.map((_, i) => (
        <group
          key={i}
          rotation={[0, Math.PI / 2, 0]}
          ref={(el) => {
            groups.current[i] = el;
          }}
        >
          <mesh
            geometry={BODY_GEOMETRY}
            material={BIRD_MATERIAL}
            scale={[1.9, 0.7, 0.7]}
          />
          <mesh
            geometry={WING_GEOMETRY}
            material={BIRD_MATERIAL}
            ref={(el) => {
              rightWings.current[i] = el;
            }}
          />
          <mesh
            geometry={WING_GEOMETRY}
            material={BIRD_MATERIAL}
            scale={[-1, 1, 1]}
            ref={(el) => {
              leftWings.current[i] = el;
            }}
          />
        </group>
      ))}
    </group>
  );
}

/* ---------------------------------------------------------------------- */
/* Арка на маршруте                                                        */
/* ---------------------------------------------------------------------- */

function DecorativeArch() {
  const { isMobile } = useResponsive();
  const radius = isMobile ? 3.1 : 2.9;

  return (
    <group>
      <mesh>
        <torusGeometry args={[radius, 0.075, 12, 56, Math.PI]} />
        <meshStandardMaterial color={GOLD} roughness={0.32} metalness={0.8} />
      </mesh>

      {[-radius, radius].map((x, i) => (
        <mesh key={`leg-${i}`} position={[x, -1.5, 0]}>
          <cylinderGeometry args={[0.06, 0.075, 3.0, 12]} />
          <meshStandardMaterial color={GOLD} roughness={0.32} metalness={0.8} />
        </mesh>
      ))}

      {[-radius, radius].map((x, i) => (
        <mesh key={`foot-${i}`} position={[x, -3.05, 0]}>
          <cylinderGeometry args={[0.3, 0.36, 0.16, 16]} />
          <meshStandardMaterial color={MARBLE} roughness={0.6} />
        </mesh>
      ))}

      {[0.35, 1.0, Math.PI / 2, Math.PI - 1.0, Math.PI - 0.35].map((angle, i) => (
        <mesh
          key={`orn-${i}`}
          position={[Math.cos(angle) * radius, Math.sin(angle) * radius, 0]}
        >
          <sphereGeometry args={[0.15, 14, 12]} />
          <meshStandardMaterial
            color={i === 2 ? GOLD_SOFT : IVORY}
            roughness={0.55}
            metalness={i === 2 ? 0.7 : 0.1}
          />
        </mesh>
      ))}

      <Text
        position={[0, radius * 0.4, 0.25]}
        fontSize={0.52}
        color={GOLD}
        font={FONT_SCRIPT}
        anchorX="center"
        anchorY="middle"
        maxWidth={radius * 1.8}
        textAlign="center"
      >
        {`${GROOM_NAME} & ${BRIDE_NAME}`}
      </Text>
    </group>
  );
}

/* ---------------------------------------------------------------------- */
/* Карточка имени                                                          */
/* ---------------------------------------------------------------------- */

function NameCard({ name }: { name: string }) {
  const { isMobile } = useResponsive();
  const r = isMobile ? 1.4 : 1.6;

  return (
    <group>
      <mesh position={[0, 0, -0.04]}>
        <circleGeometry args={[r, 44]} />
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={0.9}
          roughness={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, 0, -0.01]}>
        <torusGeometry args={[r, 0.022, 8, 56]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.3} />
      </mesh>

      <mesh position={[0, 0, -0.015]}>
        <torusGeometry args={[r - 0.14, 0.008, 8, 56]} />
        <meshStandardMaterial color={GOLD_SOFT} metalness={0.7} roughness={0.4} />
      </mesh>

      <Text
        position={[0, 0.06, 0.05]}
        fontSize={isMobile ? 0.66 : 0.74}
        color={INK}
        font={FONT_SCRIPT}
        anchorX="center"
        anchorY="middle"
        maxWidth={r * 1.7}
        textAlign="center"
      >
        {name}
      </Text>

      <mesh position={[0, -r * 0.4, 0.05]}>
        <planeGeometry args={[r * 0.66, 0.018]} />
        <meshStandardMaterial color={GOLD_SOFT} />
      </mesh>
    </group>
  );
}

/* ---------------------------------------------------------------------- */
/* Финал: павильон с невестой                                              */
/* ---------------------------------------------------------------------- */

function StandingModel({
  path,
  targetHeight,
  rotationY = 0,
}: {
  path: string;
  targetHeight: number;
  rotationY?: number;
}) {
  const { scene } = useGLTF(path);

  const model = useMemo(() => {
    const cloned = scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = targetHeight / (size.y || 1);

    // ноги на нулевой отметке, центр по X/Z
    cloned.position.set(-center.x, -box.min.y, -center.z);

    const wrapper = new THREE.Group();
    wrapper.add(cloned);
    wrapper.scale.setScalar(scale);
    wrapper.rotation.y = rotationY;
    return wrapper;
  }, [scene, targetHeight, rotationY]);

  return <primitive object={model} />;
}
useGLTF.preload(BRIDE_MODEL_PATH);

/** Арочная панель: прямоугольник с полукруглым верхом. */
function ArchPanel({
  width,
  bodyHeight,
  color,
  opacity = 1,
  metalness = 0,
  roughness = 0.9,
  position = [0, 0, 0],
}: {
  width: number;
  bodyHeight: number;
  color: string;
  opacity?: number;
  metalness?: number;
  roughness?: number;
  position?: [number, number, number];
}) {
  const geometry = useMemo(() => {
    const r = width / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-r, 0);
    shape.lineTo(-r, bodyHeight);
    shape.absarc(0, bodyHeight, r, Math.PI, 0, true);
    shape.lineTo(r, 0);
    shape.closePath();
    return new THREE.ShapeGeometry(shape, 40);
  }, [width, bodyHeight]);

  return (
    <mesh geometry={geometry} position={position}>
      <meshStandardMaterial
        color={color}
        transparent={opacity < 1}
        opacity={opacity}
        metalness={metalness}
        roughness={roughness}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function FinaleColumn({ height }: { height: number }) {
  return (
    <group>
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[1.5, 0.36, 1.5]} />
        <meshStandardMaterial color={MARBLE} roughness={0.6} />
      </mesh>

      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.54, 0.66, 0.3, 28]} />
        <meshStandardMaterial color={MARBLE} roughness={0.55} />
      </mesh>

      <mesh position={[0, height / 2 + 0.65, 0]}>
        <cylinderGeometry args={[0.38, 0.47, height, 30]} />
        <meshStandardMaterial color={MARBLE} roughness={0.45} metalness={0.06} />
      </mesh>

      <mesh position={[0, height + 0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.028, 10, 32]} />
        <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.28} />
      </mesh>

      <mesh position={[0, height + 0.84, 0]}>
        <cylinderGeometry args={[0.6, 0.4, 0.32, 28]} />
        <meshStandardMaterial color={MARBLE} roughness={0.5} />
      </mesh>

      <mesh position={[0, height + 1.06, 0]}>
        <boxGeometry args={[1.42, 0.2, 1.42]} />
        <meshStandardMaterial color={MARBLE} roughness={0.55} />
      </mesh>

      <mesh position={[0, height + 1.42, 0]}>
        <sphereGeometry args={[0.26, 18, 14]} />
        <meshStandardMaterial color={GOLD_SOFT} metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

function FinaleCandle({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.26, 0.32, 0.12, 20]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.045, 0.06, 1.6, 10]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.76, 0]}>
        <cylinderGeometry args={[0.16, 0.13, 0.1, 16]} />
        <meshStandardMaterial color={GOLD_SOFT} metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.94, 0]}>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshStandardMaterial
          color="#fff6dc"
          emissive={new THREE.Color(GOLD_SOFT)}
          emissiveIntensity={1.2}
          roughness={0.5}
        />
      </mesh>
    </group>
  );
}

function FinalePavilion() {
  const { isMobile, finaleScale, brideHeight } = useResponsive();

  const panelWidth = 8.0;
  const panelBody = 6.2;
  const panelZ = -2.6;
  const columnX = panelWidth / 2 + 1.05;
  const columnHeight = 6.4;

  const platformTop = 0.66;
  const textCenterY = 7.15;

  const [stackHeight, setStackHeight] = useState(2.3);

  const handleStackHeight = React.useCallback((value: number) => {
    setStackHeight((prev) => (Math.abs(prev - value) < 0.005 ? prev : value));
  }, []);

  const backdropItems = useMemo<StackItem[]>(
    () => [
      {
        key: 'date',
        text: WEDDING.dateShort,
        size: 0.52,
        color: GOLD,
        font: FONT_BODY,
        letterSpacing: 0.22,
        gapAfter: 0.42,
      },
      {
        key: 'names',
        text: `${GROOM_NAME} & ${BRIDE_NAME}`,
        size: 1.0,
        color: INK,
        font: FONT_SCRIPT,
        letterSpacing: 0.01,
      },
    ],
    [],
  );

  const ruleTop = textCenterY + stackHeight / 2 + 0.42;
  const ruleBottom = textCenterY - stackHeight / 2 - 0.42;

  return (
    <group scale={finaleScale}>
      <pointLight
        position={[0, 4.2, 3.2]}
        intensity={18}
        distance={22}
        decay={2}
        color="#fff3e0"
      />

      {/* задник */}
      <group position={[0, 0, panelZ]}>
        <ArchPanel
          width={panelWidth + 0.3}
          bodyHeight={panelBody + 0.15}
          color={GOLD}
          metalness={0.7}
          roughness={0.34}
          position={[0, -0.15, -0.06]}
        />
        <ArchPanel
          width={panelWidth}
          bodyHeight={panelBody}
          color="#fffdf9"
          opacity={0.97}
          roughness={0.95}
          position={[0, 0, -0.05]}
        />
        <ArchPanel
          width={panelWidth - 0.74}
          bodyHeight={panelBody - 0.37}
          color={GOLD_SOFT}
          metalness={0.6}
          roughness={0.4}
          position={[0, 0.37, -0.045]}
        />
        <ArchPanel
          width={panelWidth - 0.8}
          bodyHeight={panelBody - 0.4}
          color="#fffdf9"
          opacity={0.98}
          roughness={0.95}
          position={[0, 0.4, -0.04]}
        />

        <mesh position={[0, ruleTop, 0.02]}>
          <planeGeometry args={[2.6, 0.014]} />
          <meshStandardMaterial color={GOLD_SOFT} />
        </mesh>
        <mesh position={[0, ruleBottom, 0.02]}>
          <planeGeometry args={[3.4, 0.014]} />
          <meshStandardMaterial color={GOLD_SOFT} />
        </mesh>

        <group position={[0, textCenterY, 0.06]}>
          <TextStack
            items={backdropItems}
            maxWidth={panelWidth - 1.4}
            gap={0.42}
            z={0}
            onHeight={handleStackHeight}
          />
        </group>
      </group>

      {/* колонны по бокам */}
      <group position={[-columnX, 0, panelZ + 1.3]}>
        <FinaleColumn height={columnHeight} />
      </group>
      <group position={[columnX, 0, panelZ + 1.3]}>
        <FinaleColumn height={columnHeight} />
      </group>

      {/* подиум */}
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[3.5, 3.7, 0.22, 48]} />
        <meshStandardMaterial color={MARBLE} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.33, 0]}>
        <cylinderGeometry args={[2.9, 3.1, 0.22, 48]} />
        <meshStandardMaterial color="#fffdf9" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[2.35, 2.5, 0.22, 48]} />
        <meshStandardMaterial color={MARBLE} roughness={0.5} />
      </mesh>
      <mesh position={[0, platformTop, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.35, 0.026, 8, 60]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.3} />
      </mesh>

      {/* мягкая тень под моделью */}
      <mesh position={[0, platformTop + 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.15, 32]} />
        <meshBasicMaterial color="#8c8378" transparent opacity={0.16} />
      </mesh>

      {/* невеста — статично, без вращения */}
      <Suspense fallback={null}>
        <group position={[0, platformTop, 0]}>
          <StandingModel
            path={BRIDE_MODEL_PATH}
            targetHeight={brideHeight}
            rotationY={BRIDE_ROTATION_Y}
          />
        </group>
      </Suspense>

      {/* свечи по краям подиума */}
      <FinaleCandle position={[-2.95, 0.44, 0.9]} />
      <FinaleCandle position={[2.95, 0.44, 0.9]} />

      {/* подпись у подножия */}
      <Text
        position={[0, 0.22, 4]}
        rotation={[-Math.PI / 2.6, 0, 0]}
        fontSize={isMobile ? 0.3 : 0.32}
        color={MUTED}
        font={FONT_ITALIC}
        anchorX="center"
        anchorY="middle"
        maxWidth={6}
        textAlign="center"
        letterSpacing={0.05}
      >
        {`${WEDDING.venue} · ${WEDDING.time}`}
      </Text>
    </group>
  );
}

/* ---------------------------------------------------------------------- */
/* Небо                                                                    */
/* ---------------------------------------------------------------------- */

function SkyScene() {
  const { scene } = useGLTF(SKY_SCENE_PATH);

  useEffect(() => {
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const materials = Array.isArray(child.material)
          ? child.material
          : [child.material];
        materials.forEach((material) => {
          material.side = THREE.DoubleSide;
          material.needsUpdate = true;
        });
      }
    });
  }, [scene]);

  return <primitive object={scene} position={[0, 0, 0]} scale={1} />;
}
useGLTF.preload(SKY_SCENE_PATH);

/* ---------------------------------------------------------------------- */
/* Контент маршрута                                                        */
/* ---------------------------------------------------------------------- */

function RouteContent() {
  const { isMobile } = useResponsive();

  const welcomeItems = useMemo<StackItem[]>(
    () => [
      {
        key: 'w1',
        text: 'Құрметті қонақтар!',
        size: isMobile ? 0.38 : 0.4,
        font: FONT_DISPLAY,
        color: INK,
        gapAfter: 0.36,
      },
      {
        key: 'w2',
        text: 'Сіздерді біздің шаңырақ көтеру\nтойымызға шақырамыз',
        size: isMobile ? 0.26 : 0.27,
        font: FONT_BODY,
        color: MUTED,
      },
    ],
    [isMobile],
  );

  const dateItems = useMemo<StackItem[]>(
    () => [
      {
        key: 'd0',
        text: 'Күні мен уақыты',
        size: 0.21,
        font: FONT_ITALIC,
        color: GOLD,
        letterSpacing: 0.08,
        gapAfter: 0.28,
      },
      {
        key: 'd1',
        text: WEDDING.date,
        size: isMobile ? 0.4 : 0.44,
        font: FONT_DISPLAY,
        color: INK,
        gapAfter: 0.28,
      },
      {
        key: 'd2',
        text: `Той басталуы: ${WEDDING.time}`,
        size: 0.26,
        font: FONT_BODY,
        color: MUTED,
      },
    ],
    [isMobile],
  );

  const venueItems = useMemo<StackItem[]>(
    () => [
      {
        key: 'v0',
        text: 'Мекенжайы',
        size: 0.21,
        font: FONT_ITALIC,
        color: GOLD,
        letterSpacing: 0.08,
        gapAfter: 0.28,
      },
      {
        key: 'v1',
        text: WEDDING.venue,
        size: isMobile ? 0.32 : 0.36,
        font: FONT_DISPLAY,
        color: INK,
        gapAfter: 0.28,
      },
      {
        key: 'v2',
        text: WEDDING.address,
        size: 0.26,
        font: FONT_BODY,
        color: MUTED,
      },
    ],
    [isMobile],
  );

  const inviteItems = useMemo<StackItem[]>(
    () => [
      {
        key: 'i1',
        text: 'Тойға қош келдіңіздер!',
        size: isMobile ? 0.42 : 0.5,
        font: FONT_DISPLAY,
        color: GOLD,
        gapAfter: 0.4,
      },
      {
        key: 'i2',
        text: 'Осы қуанышты күнді\nбізбен бірге бөліскейсіздер',
        size: isMobile ? 0.25 : 0.27,
        font: FONT_BODY,
        color: MUTED,
      },
    ],
    [isMobile],
  );

  return (
    <>
      {WAYPOINTS.map((wp) => (
        <RouteWaypoint key={wp.id} config={wp}>
          {wp.id === 'welcome' && (
            <Plaque items={welcomeItems} width={4.6} minHeight={2.4} />
          )}

          {wp.id === 'groom' && <NameCard name={GROOM_NAME} />}

          {wp.id === 'and' && (
            <group>
              <Text
                fontSize={0.38}
                color={GOLD}
                font={FONT_DISPLAY}
                anchorX="center"
                anchorY="middle"
                letterSpacing={0.06}
              >
                және
              </Text>
              <mesh position={[0, -0.46, 0]}>
                <planeGeometry args={[1.5, 0.014]} />
                <meshStandardMaterial color={GOLD_SOFT} />
              </mesh>
            </group>
          )}

          {wp.id === 'bride' && <NameCard name={BRIDE_NAME} />}

          {wp.id === 'arch' && <DecorativeArch />}

          {wp.id === 'date' && (
            <Plaque items={dateItems} width={4.4} minHeight={2.4} />
          )}

          {wp.id === 'venue' && (
            <Plaque items={venueItems} width={4.6} minHeight={2.4} />
          )}

          {wp.id === 'invite' && (
            <TextStack
              items={inviteItems}
              maxWidth={isMobile ? 4.6 : 6.4}
              gap={0.36}
              z={0}
            />
          )}

          {wp.id === 'finale' && <FinalePavilion />}
        </RouteWaypoint>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------------- */
/* ДЕКОР: степь, аул, кони, деревья, орнамент                              */
/* ---------------------------------------------------------------------- */

const SHOW_GROUND = true;
const SHOW_HILLS = true;
const SHOW_AUL = true;
const SHOW_HORSES = true;

/** Тёплая приглушённая палитра. Никакой «радуги». */
const SAND = '#e9dfcd';
const SAND_EDGE = 'rgba(233,223,205,0)';
const SAGE = '#93a08a';
const SAGE_DEEP = '#7c7b46';
const OLIVE = '#a9b490';
const BARK = '#8b7a66';
const FELT = '#f7f3ea';
const FELT_SHADE = '#e5dccd';
const CLAY = '#b98a6a';
const HORSE_TONE = '#8c8e75';
const HILL_TONE = '#dcd7cc';
const BLUSH = '#efe1d6';

const GROUND_Y = -0.95;

/** Детерминированный «рандом» — одинаковая сцена на всех устройствах. */
function rnd(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Бюджет декора: на мобиле меньше инстансов. */
function useDecorBudget() {
  const { isMobile, offsetScale } = useResponsive();
  return useMemo(
    () => ({
      isMobile,
      offsetScale,
      trees: isMobile ? 18 : 34,
      grass: isMobile ? 130 : 300,
      petals: isMobile ? 60 : 130,
      yurts: isMobile ? 3 : 5,
      horses: isMobile ? 4 : 7,
      clouds: isMobile ? 10 : 22,
      mist: isMobile ? 8 : 16,
    }),
    [isMobile, offsetScale],
  );
}

/* --- Универсальный инстанс-рендерер ------------------------------------ */

interface InstanceItem {
  p: THREE.Vector3;
  s?: number | [number, number, number];
  r?: number;
  rx?: number;
  color?: string;
}

function InstancedGroup({
  geometry,
  material,
  items,
  renderOrder = 0,
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  items: InstanceItem[];
  renderOrder?: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);

  React.useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    let hasColor = false;

    items.forEach((it, i) => {
      e.set(it.rx ?? 0, it.r ?? 0, 0);
      q.setFromEuler(e);
      if (typeof it.s === 'number') s.setScalar(it.s);
      else if (Array.isArray(it.s)) s.set(it.s[0], it.s[1], it.s[2]);
      else s.setScalar(1);
      m.compose(it.p, q, s);
      mesh.setMatrixAt(i, m);
      if (it.color) {
        c.set(it.color);
        mesh.setColorAt(i, c);
        hasColor = true;
      }
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (hasColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items]);

  if (items.length === 0) return null;

  return (
    <instancedMesh
      key={items.length}
      ref={ref}
      args={[geometry, material, items.length]}
      renderOrder={renderOrder}
      frustumCulled={false}
    />
  );
}

/* --- Земля --------------------------------------------------------------- */

function SteppeGround() {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const grad = ctx.createRadialGradient(
      size / 2, size / 2, 0,
      size / 2, size / 2, size / 2,
    );
    grad.addColorStop(0, SAND);
    grad.addColorStop(0.45, SAND);
    grad.addColorStop(0.8, 'rgba(224,213,193,0.55)');
    grad.addColorStop(1, SAND_EDGE);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  if (!SHOW_GROUND || !texture) return null;

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, GROUND_Y, -24]}
      renderOrder={-2}
    >
      <circleGeometry args={[230, 48]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

/* --- Далёкие холмы (2 draw call) ---------------------------------------- */

function makeHillGeometry(peaks: [number, number][], span: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-span, 0);
  peaks.forEach(([x, y], i) => {
    const prev = i === 0 ? [-span, 0] : peaks[i - 1];
    shape.quadraticCurveTo((prev[0] + x) / 2, y * 1.15, x, y);
  });
  shape.lineTo(span, 0);
  shape.lineTo(span, -8);
  shape.lineTo(-span, -8);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 8);
}

const HILLS_FAR = makeHillGeometry(
  [[-120, 14], [-72, 7], [-30, 21], [16, 9], [62, 18], [110, 8]],
  165,
);
const HILLS_NEAR = makeHillGeometry(
  [[-95, 8], [-40, 15], [10, 6], [55, 13], [105, 5]],
  145,
);

function DistantHills() {
  if (!SHOW_HILLS) return null;
  return (
    <group>
      <mesh geometry={HILLS_FAR} position={[0, GROUND_Y, -195]}>
        <meshBasicMaterial color={HILL_TONE} transparent opacity={0.75} />
      </mesh>
      <mesh geometry={HILLS_NEAR} position={[-20, GROUND_Y, -150]}>
        <meshBasicMaterial color="#d3cec2" transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

/* --- Казахский орнамент «қошқар мүйіз» ---------------------------------- */

function buildHorn(dir: number) {
  const steps = 24;
  const turns = Math.PI * 2 * 1.25;
  const pivotX = dir * 0.34;
  const pivotY = 0.4;
  const R0 = 0.4;

  const outer: THREE.Vector2[] = [];
  const inner: THREE.Vector2[] = [];

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = u * turns;
    const r = R0 * Math.exp(-0.3 * a);
    const th = -Math.PI / 2 + dir * a;
    const cx = pivotX + Math.cos(th) * r;
    const cy = pivotY + Math.sin(th) * r;
    const w = 0.105 * (1 - u) + 0.012;
    outer.push(new THREE.Vector2(cx + Math.cos(th) * w, cy + Math.sin(th) * w));
    inner.push(new THREE.Vector2(cx - Math.cos(th) * w, cy - Math.sin(th) * w));
  }

  const shape = new THREE.Shape();
  shape.moveTo(outer[0].x, outer[0].y);
  outer.forEach((p) => shape.lineTo(p.x, p.y));
  for (let i = inner.length - 1; i >= 0; i--) shape.lineTo(inner[i].x, inner[i].y);
  shape.closePath();
  return shape;
}

const ORNAMENT_GEOMETRY = (() => {
  const drop = new THREE.Shape();
  drop.absellipse(0, 0.3, 0.07, 0.17, 0, Math.PI * 2, false, 0);
  const g = new THREE.ShapeGeometry([buildHorn(-1), buildHorn(1), drop], 10);
  g.center();
  return g;
})();

/** Материал inline — иначе applyOpacity внутри waypoint'ов «сломает» общий. */
function Ornament({
  position = [0, 0, 0],
  scale = 1,
  rotation = [0, 0, 0],
  color = GOLD,
}: {
  position?: [number, number, number];
  scale?: number;
  rotation?: [number, number, number];
  color?: string;
}) {
  return (
    <mesh
      geometry={ORNAMENT_GEOMETRY}
      position={position}
      scale={scale}
      rotation={rotation}
    >
      <meshStandardMaterial
        color={color}
        metalness={0.7}
        roughness={0.35}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/* --- Шаңырақ ------------------------------------------------------------ */

function Shanyrak({ radius = 1.05 }: { radius?: number }) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.045, 6, 36]} />
        <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 0.33, 0.028, 6, 20]} />
        <meshStandardMaterial color={GOLD_SOFT} metalness={0.8} roughness={0.32} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          rotation={[0, (i / 3) * Math.PI, 0]}
          scale={[1, 0.3, 1]}
        >
          <torusGeometry args={[radius, 0.022, 5, 20, Math.PI]} />
          <meshStandardMaterial color={GOLD_SOFT} metalness={0.8} roughness={0.34} />
        </mesh>
      ))}
    </group>
  );
}

/* --- Деревья (3 draw call на всю степь) --------------------------------- */

const TRUNK_GEOMETRY = (() => {
  const g = new THREE.CylinderGeometry(0.09, 0.16, 1, 6);
  g.translate(0, 0.5, 0);
  return g;
})();
const CROWN_GEOMETRY = new THREE.IcosahedronGeometry(1, 0);
const POPLAR_GEOMETRY = (() => {
  const g = new THREE.ConeGeometry(0.5, 1, 7);
  g.translate(0, 0.5, 0);
  return g;
})();

const TRUNK_MATERIAL = new THREE.MeshLambertMaterial({ color: BARK });
const CROWN_MATERIAL = new THREE.MeshLambertMaterial({
  color: '#ffffff',
  flatShading: true,
});
const POPLAR_MATERIAL = new THREE.MeshLambertMaterial({
  color: '#ffffff',
  flatShading: true,
});

const CROWN_TONES = [SAGE, SAGE_DEEP, OLIVE, '#9caa8d'];

function SteppeTrees() {
  const { trees, offsetScale } = useDecorBudget();

  const layout = useMemo(() => {
    const trunks: InstanceItem[] = [];
    const crowns: InstanceItem[] = [];
    const poplars: InstanceItem[] = [];

    for (let i = 0; i < trees; i++) {
      const t = 0.04 + rnd(i * 3.7) * 0.88;
      const { point, right, tangent } = getRouteFrame(t);
      const side = i % 2 === 0 ? -1 : 1;
      const dist = (7.5 + rnd(i * 9.1) * 14) * (0.6 + offsetScale * 0.4);

      const p = point
        .clone()
        .addScaledVector(right, side * dist)
        .addScaledVector(tangent, (rnd(i * 5.9) - 0.5) * 7);
      p.y = GROUND_Y;

      const h = 2.6 + rnd(i * 12.3) * 2.8;
      const rot = rnd(i * 21.1) * Math.PI * 2;
      const tone = CROWN_TONES[Math.floor(rnd(i * 31.5) * CROWN_TONES.length)];
      const tall = rnd(i * 17.7) > 0.55;

      if (tall) {
        trunks.push({ p, s: [0.75, h * 0.3, 0.75], r: rot });
        poplars.push({
          p: new THREE.Vector3(p.x, p.y + h * 0.24, p.z),
          s: [h * 0.34, h * 0.82, h * 0.34],
          r: rot,
          color: tone,
        });
      } else {
        const crownR = h * 0.33;
        trunks.push({ p, s: [1, h * 0.46, 1], r: rot });
        crowns.push({
          p: new THREE.Vector3(p.x, p.y + h * 0.46 + crownR * 0.7, p.z),
          s: [crownR * 1.15, crownR, crownR * 1.1],
          r: rot,
          color: tone,
        });
      }
    }

    return { trunks, crowns, poplars };
  }, [trees, offsetScale]);

  return (
    <group>
      <InstancedGroup
        geometry={TRUNK_GEOMETRY}
        material={TRUNK_MATERIAL}
        items={layout.trunks}
      />
      <InstancedGroup
        geometry={CROWN_GEOMETRY}
        material={CROWN_MATERIAL}
        items={layout.crowns}
      />
      <InstancedGroup
        geometry={POPLAR_GEOMETRY}
        material={POPLAR_MATERIAL}
        items={layout.poplars}
      />
    </group>
  );
}

/* --- Ковыль (1 draw call, лёгкое покачивание в вершинном шейдере) -------- */

const GRASS_TUFT_GEOMETRY = (() => {
  const pos: number[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI + 0.4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const w = 0.055;
    const tipX = (i - 1) * 0.17;
    const tipY = 0.85 + i * 0.09;
    const push = (x: number, y: number) => pos.push(x * ca, y, x * sa);
    push(-w, 0);
    push(w, 0);
    push(tipX, tipY);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
})();

const GRASS_TIME = { value: 0 };
const GRASS_MATERIAL = (() => {
  const m = new THREE.MeshLambertMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = GRASS_TIME;
    shader.vertexShader =
      'uniform float uTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float ph = instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.85;
         float sway = sin(uTime * 1.05 + ph) * 0.06 * transformed.y;
         transformed.x += sway;
         transformed.z += sway * 0.6;`,
      );
  };
  return m;
})();

const GRASS_TONES = [SAGE, OLIVE, '#b7bd9d', '#9fac91'];

function SteppeGrass() {
  const { grass, offsetScale } = useDecorBudget();

  const items = useMemo(() => {
    const list: InstanceItem[] = [];
    for (let i = 0; i < grass; i++) {
      const t = 0.02 + rnd(i * 2.3) * 0.96;
      const { point, right, tangent } = getRouteFrame(t);
      const side = i % 2 === 0 ? -1 : 1;
      const dist = 2.9 + rnd(i * 6.7) * 7.5 * (0.6 + offsetScale * 0.4);

      const p = point
        .clone()
        .addScaledVector(right, side * dist)
        .addScaledVector(tangent, (rnd(i * 8.9) - 0.5) * 4);
      p.y = GROUND_Y;

      list.push({
        p,
        s: 0.55 + rnd(i * 14.1) * 0.75,
        r: rnd(i * 19.3) * Math.PI * 2,
        color: GRASS_TONES[Math.floor(rnd(i * 27.7) * GRASS_TONES.length)],
      });
    }
    return list;
  }, [grass, offsetScale]);

  useFrame(({ clock }) => {
    GRASS_TIME.value = clock.getElapsedTime();
  });

  return (
    <InstancedGroup
      geometry={GRASS_TUFT_GEOMETRY}
      material={GRASS_MATERIAL}
      items={items}
    />
  );
}

/* --- Лепестки на дорожке (1 draw call) ---------------------------------- */

const PETAL_GEOMETRY = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.09, 0.05, 0.055, 0.16);
  s.quadraticCurveTo(0, 0.21, -0.055, 0.16);
  s.quadraticCurveTo(-0.09, 0.05, 0, 0);
  const g = new THREE.ShapeGeometry(s, 5);
  g.rotateX(-Math.PI / 2);
  return g;
})();

const PETAL_MATERIAL = new THREE.MeshBasicMaterial({
  color: '#ffffff',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.85,
});

const PETAL_TONES = [BLUSH, '#f5ece0', GOLD_SOFT, '#e8dcc9'];

function AislePetals() {
  const { petals } = useDecorBudget();

  const items = useMemo(() => {
    const list: InstanceItem[] = [];
    for (let i = 0; i < petals; i++) {
      const t = 0.05 + rnd(i * 4.1) * 0.9;
      const { point, right } = getRouteFrame(t);
      const p = point
        .clone()
        .addScaledVector(right, (rnd(i * 7.3) - 0.5) * 4.2);
      p.y = point.y - GROUND_DROP + 0.015;
      list.push({
        p,
        s: 0.7 + rnd(i * 11.9) * 0.8,
        r: rnd(i * 15.1) * Math.PI * 2,
        color: PETAL_TONES[Math.floor(rnd(i * 23.9) * PETAL_TONES.length)],
      });
    }
    return list;
  }, [petals]);

  return (
    <InstancedGroup
      geometry={PETAL_GEOMETRY}
      material={PETAL_MATERIAL}
      items={items}
    />
  );
}

/* --- Золотая окантовка дорожки (2 draw call) ---------------------------- */

function AisleEdging({ width = 2.34 }: { width?: number }) {
  const geometries = useMemo(() => {
    const build = (sign: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 90; i++) {
        const t = i / 90;
        const { point, right } = getRouteFrame(t);
        const p = point.clone().addScaledVector(right, sign * width);
        p.y = point.y - GROUND_DROP + 0.02;
        pts.push(p);
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      return new THREE.TubeGeometry(curve, 110, 0.028, 4, false);
    };
    return [build(-1), build(1)];
  }, [width]);

  return (
    <group>
      {geometries.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color={GOLD_SOFT} metalness={0.75} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

/* --- Аул: юрты (5 draw call на весь аул) -------------------------------- */

const YURT_BODY_GEO = new THREE.CylinderGeometry(1, 1.03, 0.62, 14, 1, true);
const YURT_ROOF_GEO = new THREE.ConeGeometry(1.07, 0.7, 14);
const YURT_BAND_GEO = new THREE.TorusGeometry(1.01, 0.028, 5, 18);
const YURT_CROWN_GEO = new THREE.TorusGeometry(0.15, 0.035, 5, 12);
const YURT_DOOR_GEO = new THREE.PlaneGeometry(0.44, 0.46);

const YURT_FELT_MAT = new THREE.MeshLambertMaterial({
  color: FELT,
  side: THREE.DoubleSide,
});
const YURT_ROOF_MAT = new THREE.MeshLambertMaterial({ color: FELT_SHADE });
const YURT_TRIM_MAT = new THREE.MeshStandardMaterial({
  color: GOLD_SOFT,
  metalness: 0.6,
  roughness: 0.45,
});
const YURT_DOOR_MAT = new THREE.MeshLambertMaterial({
  color: CLAY,
  side: THREE.DoubleSide,
});

function SteppeAul() {
  const { yurts } = useDecorBudget();

  const parts = useMemo(() => {
    const body: InstanceItem[] = [];
    const roof: InstanceItem[] = [];
    const band: InstanceItem[] = [];
    const crown: InstanceItem[] = [];
    const door: InstanceItem[] = [];

    for (let i = 0; i < yurts; i++) {
      const t = 0.25 + rnd(i * 4.2) * 0.6;
      const { point, right } = getRouteFrame(t);
      const side = i % 2 === 0 ? -1 : 1;
      const dist = 34 + rnd(i * 8.8) * 28;
      const base = point.clone().addScaledVector(right, side * dist);
      base.y = GROUND_Y;

      const s = 2.6 + rnd(i * 3.3) * 1.7;
      const rot = rnd(i * 6.1) * Math.PI * 2;
      const at = (y: number) =>
        new THREE.Vector3(base.x, base.y + y * s, base.z);

      body.push({ p: at(0.31), s, r: rot });
      roof.push({ p: at(0.97), s, r: rot });
      band.push({ p: at(0.5), s, r: rot, rx: Math.PI / 2 });
      crown.push({ p: at(1.33), s, r: rot, rx: Math.PI / 2 });
      door.push({
        p: new THREE.Vector3(
          base.x + Math.sin(rot) * 1.02 * s,
          base.y + 0.23 * s,
          base.z + Math.cos(rot) * 1.02 * s,
        ),
        s,
        r: rot,
      });
    }

    return { body, roof, band, crown, door };
  }, [yurts]);

  if (!SHOW_AUL) return null;

  return (
    <group>
      <InstancedGroup geometry={YURT_BODY_GEO} material={YURT_FELT_MAT} items={parts.body} />
      <InstancedGroup geometry={YURT_ROOF_GEO} material={YURT_ROOF_MAT} items={parts.roof} />
      <InstancedGroup geometry={YURT_BAND_GEO} material={YURT_TRIM_MAT} items={parts.band} />
      <InstancedGroup geometry={YURT_CROWN_GEO} material={YURT_TRIM_MAT} items={parts.crown} />
      <InstancedGroup geometry={YURT_DOOR_GEO} material={YURT_DOOR_MAT} items={parts.door} />
    </group>
  );
}

/* --- Кони: плоские силуэты, билборд по Y -------------------------------- */

const HORSE_OUTLINE: [number, number][] = [
  [0.14, 0.88], [0.34, 0.95], [0.60, 0.88], [0.80, 0.94],
  [0.97, 1.30], [1.10, 1.38], [1.28, 1.22], [1.30, 1.10],
  [1.18, 1.06], [1.02, 1.10], [0.92, 0.88], [0.88, 0.70],
  [0.92, 0.40], [0.90, 0.00], [0.80, 0.00], [0.80, 0.42],
  [0.66, 0.60], [0.44, 0.58], [0.34, 0.42], [0.30, 0.20],
  [0.30, 0.00], [0.20, 0.00], [0.20, 0.24], [0.16, 0.46],
  [0.10, 0.66], [0.02, 0.60], [-0.05, 0.30], [0.02, 0.24],
  [0.08, 0.52],
];

const HORSE_GEOMETRY = (() => {
  const s = new THREE.Shape();
  HORSE_OUTLINE.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.translate(-0.62, 0, 0);
  return g;
})();

const HORSE_MATERIAL = new THREE.MeshBasicMaterial({
  color: HORSE_TONE,
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.88,
});

function HorseHerd() {
  const { horses } = useDecorBudget();
  const refs = useRef<(THREE.Mesh | null)[]>([]);

  const layout = useMemo(() => {
    const list: { p: THREE.Vector3; s: number }[] = [];
    for (let i = 0; i < horses; i++) {
      const t = 0.2 + rnd(i * 5.5) * 0.65;
      const { point, right } = getRouteFrame(t);
      const side = rnd(i * 9.9) > 0.5 ? 1 : -1;
      const dist = 22 + rnd(i * 13.1) * 26;
      const p = point.clone().addScaledVector(right, side * dist);
      p.z += (rnd(i * 3.9) - 0.5) * 14;
      p.y = GROUND_Y;
      list.push({ p, s: rnd(i * 7.1) > 0.75 ? 1.15 : 1.7 + rnd(i * 2.7) * 0.4 });
    }
    return list;
  }, [horses]);

  useFrame(({ camera }) => {
    for (let i = 0; i < refs.current.length; i++) {
      const mesh = refs.current[i];
      if (!mesh) continue;
      mesh.rotation.y = Math.atan2(
        camera.position.x - mesh.position.x,
        camera.position.z - mesh.position.z,
      );
    }
  });

  if (!SHOW_HORSES) return null;

  return (
    <group>
      {layout.map((h, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          geometry={HORSE_GEOMETRY}
          material={HORSE_MATERIAL}
          position={h.p}
          scale={h.s}
        />
      ))}
    </group>
  );
}

/* --- Декор у табличек: вазоны, туи, стелы с орнаментом ------------------ */

const D_PLINTH_GEO = (() => {
  const g = new THREE.BoxGeometry(0.8, 0.22, 0.8);
  g.translate(0, 0.11, 0);
  return g;
})();
const D_PEDESTAL_GEO = (() => {
  const g = new THREE.CylinderGeometry(0.26, 0.34, 1.5, 10);
  g.translate(0, 0.75, 0);
  return g;
})();
const D_BOWL_GEO = (() => {
  const g = new THREE.CylinderGeometry(0.5, 0.3, 0.4, 12);
  g.translate(0, 0.2, 0);
  return g;
})();
const D_FLOWERS_GEO = new THREE.IcosahedronGeometry(0.52, 1);
const D_POT_GEO = (() => {
  const g = new THREE.CylinderGeometry(0.34, 0.26, 0.5, 10);
  g.translate(0, 0.25, 0);
  return g;
})();
const D_CYPRESS_GEO = (() => {
  const g = new THREE.ConeGeometry(0.4, 2.3, 8);
  g.translate(0, 1.15, 0);
  return g;
})();
const D_SLAB_GEO = (() => {
  const g = new THREE.BoxGeometry(0.86, 2.1, 0.13);
  g.translate(0, 1.05, 0);
  return g;
})();
const D_RING_GEO = new THREE.TorusGeometry(0.3, 0.022, 5, 18);

const D_MARBLE_MAT = new THREE.MeshLambertMaterial({ color: MARBLE });
const D_GOLD_MAT = new THREE.MeshStandardMaterial({
  color: GOLD,
  metalness: 0.75,
  roughness: 0.33,
  side: THREE.DoubleSide,
});
const D_FLOWER_MAT = new THREE.MeshLambertMaterial({
  color: '#ffffff',
  flatShading: true,
});
const D_POT_MAT = new THREE.MeshLambertMaterial({ color: CLAY });
const D_CYPRESS_MAT = new THREE.MeshLambertMaterial({
  color: SAGE_DEEP,
  flatShading: true,
});

const FLOWER_TONES = [BLUSH, '#f6efe4', '#eadfd0', '#f1e3d5'];

function WaypointDecor() {
  const { offsetScale } = useResponsive();

  const parts = useMemo(() => {
    const plinth: InstanceItem[] = [];
    const pedestal: InstanceItem[] = [];
    const bowl: InstanceItem[] = [];
    const flowers: InstanceItem[] = [];
    const pot: InstanceItem[] = [];
    const cypress: InstanceItem[] = [];
    const slab: InstanceItem[] = [];
    const ring: InstanceItem[] = [];
    const ornament: InstanceItem[] = [];

    let n = 0;

    WAYPOINTS.forEach((wp, wi) => {
      if (wp.id === 'finale') return;

      const { point, right, tangent } = getRouteFrame(wp.t);
      const rotY = Math.atan2(-tangent.x, -tangent.z);
      const lateral = Math.max((wp.offset ?? 0) * offsetScale + 2.3, 3.5);

      [-1, 1].forEach((sign) => {
        const p = point
          .clone()
          .addScaledVector(right, sign * lateral)
          .addScaledVector(tangent, (rnd(n * 6.3) - 0.5) * 1.6);
        p.y = GROUND_Y;

        const type = (wi + (sign > 0 ? 1 : 0)) % 3;
        const jitter = 0.92 + rnd(n * 4.7) * 0.18;
        const at = (y: number) => new THREE.Vector3(p.x, p.y + y * jitter, p.z);

        plinth.push({ p, s: jitter, r: rotY });

        if (type === 0) {
          pedestal.push({ p: at(0.22), s: jitter, r: rotY });
          bowl.push({ p: at(1.7), s: jitter, r: rotY });
          flowers.push({
            p: at(2.28),
            s: jitter * (0.9 + rnd(n * 9.1) * 0.25),
            r: rnd(n * 12.7) * Math.PI * 2,
            color: FLOWER_TONES[Math.floor(rnd(n * 16.3) * FLOWER_TONES.length)],
          });
          ring.push({ p: at(1.68), s: jitter, r: rotY, rx: Math.PI / 2 });
        } else if (type === 1) {
          pot.push({ p: at(0.22), s: jitter, r: rotY });
          cypress.push({ p: at(0.66), s: jitter, r: rnd(n * 8.3) * Math.PI * 2 });
          ring.push({ p: at(0.68), s: jitter * 1.05, r: rotY, rx: Math.PI / 2 });
        } else {
          slab.push({ p: at(0.22), s: jitter, r: rotY });
          ornament.push({ p: at(1.5), s: jitter * 0.62, r: rotY });
        }

        n++;
      });
    });

    return { plinth, pedestal, bowl, flowers, pot, cypress, slab, ring, ornament };
  }, [offsetScale]);

  return (
    <group>
      <InstancedGroup geometry={D_PLINTH_GEO} material={D_MARBLE_MAT} items={parts.plinth} />
      <InstancedGroup geometry={D_PEDESTAL_GEO} material={D_MARBLE_MAT} items={parts.pedestal} />
      <InstancedGroup geometry={D_BOWL_GEO} material={D_MARBLE_MAT} items={parts.bowl} />
      <InstancedGroup geometry={D_FLOWERS_GEO} material={D_FLOWER_MAT} items={parts.flowers} />
      <InstancedGroup geometry={D_POT_GEO} material={D_POT_MAT} items={parts.pot} />
      <InstancedGroup geometry={D_CYPRESS_GEO} material={D_CYPRESS_MAT} items={parts.cypress} />
      <InstancedGroup geometry={D_SLAB_GEO} material={D_MARBLE_MAT} items={parts.slab} />
      <InstancedGroup geometry={D_RING_GEO} material={D_GOLD_MAT} items={parts.ring} />
      <InstancedGroup geometry={ORNAMENT_GEOMETRY} material={D_GOLD_MAT} items={parts.ornament} />
    </group>
  );
}

/* --- Птицы с учётом мобилы ---------------------------------------------- */

function Birds() {
  const { isMobile } = useResponsive();
  return (
    <group>
      <BirdFlock count={4} height={16} z={2} speed={3.2} seed={0} />
      <BirdFlock count={4} height={14} z={-32} speed={2.6} seed={1} />
      {!isMobile && <BirdFlock count={4} height={17} z={-64} speed={3.6} seed={2} />}
    </group>
  );
}


/* ---------------------------------------------------------------------- */
/* Туман и облака                                                          */
/* ---------------------------------------------------------------------- */

/** Насколько долго (в долях скролла) сцена «проявляется» из белизны. */
const REVEAL_END = 0.11;

/** Раскрытый туман — то, к чему приходим после проявления. */
const FOG_NEAR = 55;
const FOG_FAR = 215;

/** Закрытый туман — молоко на самом старте. */
const FOG_NEAR_CLOSED = 0.4;
const FOG_FAR_CLOSED = 11;

/* --- Текстура облачного клубка ------------------------------------------ */

let cloudTextureCache: THREE.Texture | null = null;

function getCloudTexture() {
  if (cloudTextureCache) return cloudTextureCache;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const puff = (x: number, y: number, r: number, a: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.5, `rgba(255,255,255,${a * 0.55})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    puff(128, 148, 86, 0.82);
    puff(76, 158, 60, 0.68);
    puff(182, 154, 64, 0.7);
    puff(110, 114, 54, 0.58);
    puff(160, 122, 46, 0.52);
    puff(44, 174, 38, 0.4);
    puff(214, 172, 36, 0.38);
    puff(128, 186, 70, 0.34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cloudTextureCache = tex;
  return tex;
}

/* --- Материалы ---------------------------------------------------------- */

const CLOUD_TIME = { value: 0 };
const CLOUD_PLANE_GEO = new THREE.PlaneGeometry(1, 1);

let cloudMaterialCache: THREE.MeshBasicMaterial | null = null;

/**
 * Биллборд считается в вершинном шейдере: инстансы не разворачиваются
 * на CPU, поэтому сотня облаков стоит ровно один draw call и ноль работы
 * на кадр. Масштаб берётся напрямую из диагонали instanceMatrix,
 * поэтому облакам нельзя задавать поворот — только scale и позицию.
 */
function getCloudMaterial() {
  if (cloudMaterialCache) return cloudMaterialCache;

  const m = new THREE.MeshBasicMaterial({
    map: getCloudTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });

  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = CLOUD_TIME;
    shader.vertexShader =
      'uniform float uTime;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        vec4 cloudCenter = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float drift = uTime * 0.16 + cloudCenter.z * 0.07 + cloudCenter.x * 0.05;
        cloudCenter.x += sin(drift) * 1.7;
        cloudCenter.y += sin(drift * 0.63 + 1.3) * 0.55;
        vec4 mvCenter = modelViewMatrix * cloudCenter;
        float sx = instanceMatrix[0].x;
        float sy = instanceMatrix[1].y;
        vec4 mvPosition = mvCenter + vec4(transformed.x * sx, transformed.y * sy, 0.0, 0.0);
        gl_Position = projectionMatrix * mvPosition;
        `,
      );
  };

  cloudMaterialCache = m;
  return m;
}

let mistMaterialCache: THREE.MeshBasicMaterial | null = null;

function getMistMaterial() {
  if (mistMaterialCache) return mistMaterialCache;
  mistMaterialCache = new THREE.MeshBasicMaterial({
    map: getCloudTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.34,
  });
  return mistMaterialCache;
}

/* --- Туман, управляемый скроллом ---------------------------------------- */

function ScrollFog() {
  const scrollRef = useScrollRef();
  const scene = useThree((state) => state.scene);

  useFrame(() => {
    const fog = scene.fog as THREE.Fog | null;
    if (!fog || !(fog as THREE.Fog).isFog) return;

    const p = THREE.MathUtils.clamp(
      scrollRef.current.smooth / REVEAL_END,
      0,
      1,
    );
    const eased = p * p * (3 - 2 * p);

    fog.near = THREE.MathUtils.lerp(FOG_NEAR_CLOSED, FOG_NEAR, eased);
    fog.far = THREE.MathUtils.lerp(FOG_FAR_CLOSED, FOG_FAR, eased);
  });

  return null;
}

/* --- Облака ------------------------------------------------------------- */

function CloudLayer() {
  const { clouds } = useDecorBudget();

  const items = useMemo(() => {
    if (typeof document === 'undefined') return [];

    const list: InstanceItem[] = [];
    const entry = Math.round(clouds * 0.45);

    // Плотная пробка на входе — камера сквозь неё проезжает.
    for (let i = 0; i < entry; i++) {
      const t = 0.012 + rnd(i * 4.7) * 0.15;
      const { point, right } = getRouteFrame(t);
      const side = i % 2 === 0 ? -1 : 1;

      const p = point
        .clone()
        .addScaledVector(right, side * (0.5 + rnd(i * 8.3) * 8));
      p.y += (rnd(i * 11.1) - 0.5) * 5.5;

      const w = 6 + rnd(i * 13.7) * 7;
      list.push({
        p,
        s: [rnd(i * 17.3) > 0.5 ? w : -w, w * (0.5 + rnd(i * 19.9) * 0.2), 1],
      });
    }

    // Разреженная гряда по сторонам и вдали.
    for (let i = entry; i < clouds; i++) {
      const t = 0.12 + rnd(i * 3.1) * 0.9;
      const { point, right } = getRouteFrame(t);
      const side = i % 2 === 0 ? -1 : 1;

      const p = point
        .clone()
        .addScaledVector(right, side * (20 + rnd(i * 6.9) * 45));
      p.y = GROUND_Y + 7 + rnd(i * 9.7) * 15;

      const w = 15 + rnd(i * 12.1) * 16;
      list.push({
        p,
        s: [rnd(i * 21.7) > 0.5 ? w : -w, w * (0.4 + rnd(i * 23.3) * 0.18), 1],
      });
    }

    return list;
  }, [clouds]);

  useFrame(({ clock }) => {
    CLOUD_TIME.value = clock.getElapsedTime();
  });

  if (items.length === 0) return null;

  return (
    <InstancedGroup
      geometry={CLOUD_PLANE_GEO}
      material={getCloudMaterial()}
      items={items}
      renderOrder={6}
    />
  );
}

/* --- Низовая дымка над землёй ------------------------------------------- */

function GroundMist() {
  const { mist } = useDecorBudget();

  const items = useMemo(() => {
    if (typeof document === 'undefined') return [];

    const list: InstanceItem[] = [];
    for (let i = 0; i < mist; i++) {
      const t = rnd(i * 5.3) * 0.98;
      const { point, right, tangent } = getRouteFrame(t);
      const side = i % 2 === 0 ? -1 : 1;

      const p = point
        .clone()
        .addScaledVector(right, side * (5 + rnd(i * 7.9) * 22))
        .addScaledVector(tangent, (rnd(i * 10.3) - 0.5) * 10);
      p.y = GROUND_Y + 0.25 + rnd(i * 14.9) * 0.5;

      list.push({
        p,
        s: 9 + rnd(i * 18.1) * 11,
        r: rnd(i * 22.7) * Math.PI * 2,
        rx: -Math.PI / 2,
      });
    }
    return list;
  }, [mist]);

  if (items.length === 0) return null;

  return (
    <InstancedGroup
      geometry={CLOUD_PLANE_GEO}
      material={getMistMaterial()}
      items={items}
      renderOrder={4}
    />
  );
}

/* ---------------------------------------------------------------------- */
/* Сцена внутри Canvas                                                     */
/* ---------------------------------------------------------------------- */

function SceneContents() {
  return (
    <ResponsiveProvider>
      <AdaptiveCamera />
      <ScrollDriver />
      <ScrollFog />

      <Suspense fallback={null}>
        <SkyScene />
      </Suspense>

      {/* окружение */}
      <SteppeGround />
      <DistantHills />
      <SteppeAul />
      <HorseHerd />
      <SteppeTrees />
      <SteppeGrass />

      {/* дорожка */}
      <AislePath />
      <AisleEdging />
      <AislePetals />
      <ColumnGate />
      <AisleCandles />
      <WaypointDecor />

      <Birds />
      <GroundMist />
      <CloudLayer />
      <DebugRoute />

      <Suspense fallback={null}>
        <RouteContent />
      </Suspense>

      <CameraRig />
    </ResponsiveProvider>
  );
}

/* ---------------------------------------------------------------------- */
/* Основной компонент                                                      */
/* ---------------------------------------------------------------------- */

export default function WeddingRouteScene() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const scrollState = useRef<ScrollState>({ target: 0, smooth: 0 });
  const [hintVisible, setHintVisible] = useState(true);
  const [progressPercent, setProgressPercent] = useState(0);

  useEffect(() => {
    let frame = 0;

    const handleScroll = () => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const total = section.offsetHeight - window.innerHeight;
      const scrolled = -rect.top;
      const progress =
        total > 0 ? THREE.MathUtils.clamp(scrolled / total, 0, 1) : 0;

      scrollState.current.target = progress;

      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setHintVisible(progress < 0.02);
        setProgressPercent(progress);
      });
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    window.addEventListener('orientationchange', handleScroll);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      window.removeEventListener('orientationchange', handleScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      style={{ height: `${ROUTE_LENGTH_VH}vh` }}
      className="relative w-full bg-white"
    >
      <div
        className="sticky top-0 w-full overflow-hidden bg-white"
        style={{ height: '100svh' }}
      >
        <Canvas
          camera={{ fov: 55, near: 0.1, far: 200000 }}
          dpr={[1, 1.6]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          performance={{ min: 0.5 }}
        >
          <color attach="background" args={['#ffffff']} />
          <fog attach="fog" args={['#ffffff', 0.4, 11]} />

          <ambientLight intensity={0.85} />
          <hemisphereLight args={['#fff8ec', '#d9cfbc', 0.7]} />
          <directionalLight position={[8, 14, 8]} intensity={1.05} color="#fff4e2" />
          <directionalLight position={[-7, 6, -9]} intensity={0.35} color="#eef1f6" />

          <ScrollContext.Provider value={scrollState}>
            <SceneContents />
          </ScrollContext.Provider>
        </Canvas>

                <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 46%, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.97) 40%, #ffffff 70%)',
            opacity: Math.max(0, 1 - progressPercent / 0.075),
          }}
        />

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(255,255,255,0) 30%, rgba(255,255,255,0.75) 78%, rgba(255,255,255,0.95) 100%)',
            opacity: Math.max(0, 1 - progressPercent / 0.24),
          }}
        />

        <div className="pointer-events-none absolute right-6 top-1/2 hidden h-40 w-px -translate-y-1/2 bg-neutral-200 md:block">
          <div
            className="w-px bg-[#c9a227] transition-[height] duration-200"
            style={{ height: `${progressPercent * 100}%` }}
          />
        </div>

        {DEBUG_ROUTE && (
          <div className="pointer-events-none absolute left-4 top-4 rounded bg-black/70 px-2 py-1 font-mono text-xs text-white">
            t = {progressPercent.toFixed(3)}
          </div>
        )}

        <div
          className={`pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 px-6 text-center transition-opacity duration-700 ${
            hintVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="text-xs tracking-widest text-neutral-500 sm:text-sm">
            ЖАЛҒАСТЫРУ ҮШІН СКРОЛЛ ЖАСАҢЫЗ
          </span>
          <div className="h-8 w-px animate-pulse bg-neutral-400" />
        </div>
      </div>
    </section>
  );
}