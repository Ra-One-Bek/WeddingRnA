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
    yOffset: -2.52,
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

      <PlaqueSprig position={[0, -h / 2 + 0.42, 0.02]} scale={0.75} />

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
    const baseY = point.y - FLOOR_DROP;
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
        <mesh key={`leg-${i}`} position={[x, -0.96, 0]}>
          <cylinderGeometry args={[0.06, 0.075, 1.92, 12]} />
          <meshStandardMaterial color={GOLD} roughness={0.32} metalness={0.8} />
        </mesh>
      ))}

      {[-radius, radius].map((x, i) => (
        <mesh key={`foot-${i}`} position={[x, -1.88, 0]}>
          <cylinderGeometry args={[0.3, 0.36, 0.16, 16]} />
          <meshStandardMaterial color={MARBLE} roughness={0.6} />
        </mesh>
      ))}

      {[0.3, 0.85, Math.PI / 2, Math.PI - 0.85, Math.PI - 0.3].map((angle, i) => (
        <FlowerCluster
          key={`flo-${i}`}
          position={[Math.cos(angle) * radius, Math.sin(angle) * radius, 0.1]}
          scale={i === 2 ? 1.5 : 1.15}
          rotation={angle - Math.PI / 2}
          tone={i % 2 === 0 ? '#ffffff' : CREAM}
        />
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
        
        <FlowerCluster position={[-2.2, ruleBottom - 0.5, 0.1]} scale={1.4} />
        <FlowerCluster position={[2.2, ruleBottom - 0.5, 0.1]} scale={1.4} tone={CREAM} />
        <FlowerCluster position={[0, ruleTop + 0.7, 0.1]} scale={1.1} />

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
/* ДЕКОР: свадебный зал — белый / мокрый асфальт / золото                  */
/* ---------------------------------------------------------------------- */

const SHOW_FLOOR = true;
const SHOW_DRAPERY = true;
const SHOW_TABLES = true;
const SHOW_LIGHTS = true;
const SHOW_HEDGE = true;

const ASPHALT = '#3b4046';
const ASPHALT_SOFT = '#5a616a';
const LINEN = '#fdfaf5';
const CREAM = '#f3ece1';
const GREENERY = '#414b46';
const GREENERY_SOFT = '#55605a';
const BULB = '#ffeec6';

const FLOOR_DROP = GROUND_DROP + 0.02;
const ROUTE_LENGTH = ROUTE_CURVE.getLength();

/** Детерминированный «рандом» — сцена одинакова на всех устройствах. */
function rnd(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Точка на полу зала. Пол повторяет высоту маршрута. */
function floorPoint(t: number, lateral: number, forward = 0) {
  const { point, right, tangent } = getRouteFrame(t);
  const p = point
    .clone()
    .addScaledVector(right, lateral)
    .addScaledVector(tangent, forward);
  p.y = point.y - FLOOR_DROP;
  return p;
}

/** То же, но с продолжением за края маршрута (u может быть <0 или >1). */
function floorPointExt(u: number, lateral: number) {
  if (u >= 0 && u <= 1) return floorPoint(u, lateral);
  const t = u < 0 ? 0 : 1;
  const { point, right, tangent } = getRouteFrame(t);
  const p = point
    .clone()
    .addScaledVector(right, lateral)
    .addScaledVector(tangent, (u - t) * ROUTE_LENGTH);
  p.y = point.y - FLOOR_DROP;
  return p;
}

function facing(x: number, z: number) {
  return Math.atan2(x, z);
}

/** Склейка геометрий в одну — экономит draw call'ы. */
function mergeGeoms(parts: THREE.BufferGeometry[]) {
  const pos: number[] = [];
  const nor: number[] = [];
  parts.forEach((part) => {
    const g = part.index ? part.toNonIndexed() : part;
    const p = g.attributes.position.array as ArrayLike<number>;
    const n = g.attributes.normal.array as ArrayLike<number>;
    for (let i = 0; i < p.length; i++) pos.push(p[i]);
    for (let i = 0; i < n.length; i++) nor.push(n[i]);
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

function useDecorBudget() {
  const { isMobile } = useResponsive();
  return useMemo(
    () => ({
      isMobile,
      tables: isMobile ? 4 : 8,
      seats: isMobile ? 5 : 6,
      topiary: isMobile ? 14 : 26,
      hedge: isMobile ? 24 : 48,
      petals: isMobile ? 70 : 150,
      drapes: isMobile ? 12 : 22,
      bulbs: isMobile ? 30 : 60,
      chandeliers: isMobile ? 2 : 4,
    }),
    [isMobile],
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
    const hasColor = items.some((it) => it.color);

    items.forEach((it, i) => {
      e.set(it.rx ?? 0, it.r ?? 0, 0);
      q.setFromEuler(e);
      if (typeof it.s === 'number') s.setScalar(it.s);
      else if (Array.isArray(it.s)) s.set(it.s[0], it.s[1], it.s[2]);
      else s.setScalar(1);
      m.compose(it.p, q, s);
      mesh.setMatrixAt(i, m);
      if (hasColor) {
        c.set(it.color ?? '#ffffff');
        mesh.setColorAt(i, c);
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

/* --- Пол: полированный мокрый асфальт ----------------------------------- */

function makeFloorTexture() {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Поперёк зала: белый по краям, тёмный в центре.
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.14, '#e6e8ea');
  grad.addColorStop(0.3, ASPHALT_SOFT);
  grad.addColorStop(0.46, ASPHALT);
  grad.addColorStop(0.54, ASPHALT);
  grad.addColorStop(0.7, ASPHALT_SOFT);
  grad.addColorStop(0.86, '#e6e8ea');
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Швы плит поперёк прохода.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  [0, h / 2].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  });

  // Влажные блики.
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) {
    const x = 18 + rnd(i * 3.3) * (w - 36);
    ctx.fillRect(x, 0, 2 + rnd(i * 7.7) * 4, h);
  }
  ctx.globalAlpha = 1;

  return canvas;
}

function BanquetFloor() {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const tex = new THREE.CanvasTexture(makeFloorTexture());
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 30);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const geometry = useMemo(() => {
    const halfWidth = 36;
    const from = -0.35;
    const to = 1.3;
    const segments = 96;

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= segments; i++) {
      const u = from + ((to - from) * i) / segments;
      const a = floorPointExt(u, -halfWidth);
      const b = floorPointExt(u, halfWidth);
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
      uvs.push(0, u, 1, u);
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
  }, []);

  if (!SHOW_FLOOR || !texture) return null;

  return (
    <mesh geometry={geometry} renderOrder={-2}>
      <meshLambertMaterial map={texture} />
    </mesh>
  );
}

/* --- Мягкие отсветы на полу --------------------------------------------- */

let glowTextureCache: THREE.Texture | null = null;

function getGlowTexture() {
  if (glowTextureCache) return glowTextureCache;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,240,205,0.9)');
    g.addColorStop(0.45, 'rgba(255,236,195,0.35)');
    g.addColorStop(1, 'rgba(255,236,195,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  glowTextureCache = tex;
  return tex;
}

const FLAT_PLANE_GEO = (() => {
  const g = new THREE.PlaneGeometry(1, 1);
  g.rotateX(-Math.PI / 2);
  return g;
})();

let glowMaterialCache: THREE.MeshBasicMaterial | null = null;

function getGlowMaterial() {
  if (glowMaterialCache) return glowMaterialCache;
  glowMaterialCache = new THREE.MeshBasicMaterial({
    map: getGlowTexture(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.55,
  });
  return glowMaterialCache;
}

/* --- Драпировки по периметру -------------------------------------------- */

const DRAPE_PANEL_GEO = (() => {
  const g = new THREE.PlaneGeometry(1, 1, 10, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, Math.sin(x * Math.PI * 5) * 0.07 * (y + 0.5));
  }
  g.translate(0, 0.5, 0);
  g.computeVertexNormals();
  return g;
})();

const DRAPE_MATERIAL = new THREE.MeshLambertMaterial({
  color: '#ffffff',
  side: THREE.DoubleSide,
});

const RAIL_MATERIAL = new THREE.MeshStandardMaterial({
  color: GOLD_SOFT,
  metalness: 0.75,
  roughness: 0.35,
});

const GOLD_MATERIAL = new THREE.MeshStandardMaterial({
  color: GOLD,
  metalness: 0.78,
  roughness: 0.32,
});

const DRAPE_LATERAL = 30;
const DRAPE_HEIGHT = 13;

function HallDrapery() {
  const { drapes } = useDecorBudget();

  const panels = useMemo(() => {
    const list: InstanceItem[] = [];
    const perSide = Math.max(Math.floor(drapes / 2), 2);

    [-1, 1].forEach((sign) => {
      for (let i = 0; i < perSide; i++) {
        const u = -0.2 + (i / (perSide - 1)) * 1.35;
        const p = floorPointExt(u, sign * DRAPE_LATERAL);
        const { right } = getRouteFrame(THREE.MathUtils.clamp(u, 0, 1));
        list.push({
          p,
          s: [5.4, DRAPE_HEIGHT, 1],
          r: facing(-sign * right.x, -sign * right.z),
          color: i % 2 === 0 ? '#ffffff' : CREAM,
        });
      }
    });

    return list;
  }, [drapes]);

  const rails = useMemo(
    () =>
      [-1, 1].map((sign) => {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 40; i++) {
          const p = floorPointExt(-0.22 + (i / 40) * 1.4, sign * DRAPE_LATERAL);
          p.y += DRAPE_HEIGHT + 0.15;
          pts.push(p);
        }
        return new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(pts),
          60,
          0.07,
          5,
          false,
        );
      }),
    [],
  );

  if (!SHOW_DRAPERY) return null;

  return (
    <group>
      <InstancedGroup
        geometry={DRAPE_PANEL_GEO}
        material={DRAPE_MATERIAL}
        items={panels}
      />
      {rails.map((g, i) => (
        <mesh key={i} geometry={g} material={RAIL_MATERIAL} />
      ))}
    </group>
  );
}

/* --- Гирлянды с лампочками ---------------------------------------------- */

const BULB_GEOMETRY = new THREE.SphereGeometry(0.085, 8, 6);
const BULB_MATERIAL = new THREE.MeshBasicMaterial({ color: BULB });
const WIRE_MATERIAL = new THREE.MeshBasicMaterial({ color: '#b9ab8c' });

const STRING_LATERAL = 19;
const STRING_HEIGHT = 6.4;

function stringLightPoint(u: number, sign: number) {
  const p = floorPointExt(u, sign * STRING_LATERAL);
  p.y += STRING_HEIGHT - Math.abs(Math.sin(u * Math.PI * 11)) * 0.8;
  return p;
}

function StringLights() {
  const { bulbs } = useDecorBudget();

  const wires = useMemo(
    () =>
      [-1, 1].map((sign) => {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 110; i++) {
          pts.push(stringLightPoint(-0.12 + (i / 110) * 1.24, sign));
        }
        return new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(pts),
          130,
          0.016,
          3,
          false,
        );
      }),
    [],
  );

  const lamps = useMemo(() => {
    const list: InstanceItem[] = [];
    const perSide = Math.max(Math.floor(bulbs / 2), 4);
    [-1, 1].forEach((sign) => {
      for (let i = 0; i < perSide; i++) {
        const p = stringLightPoint(-0.1 + (i / (perSide - 1)) * 1.2, sign);
        p.y -= 0.12;
        list.push({ p, s: 0.85 + rnd(i * 5.3) * 0.4 });
      }
    });
    return list;
  }, [bulbs]);

  if (!SHOW_LIGHTS) return null;

  return (
    <group>
      {wires.map((g, i) => (
        <mesh key={i} geometry={g} material={WIRE_MATERIAL} />
      ))}
      <InstancedGroup
        geometry={BULB_GEOMETRY}
        material={BULB_MATERIAL}
        items={lamps}
      />
    </group>
  );
}

/* --- Люстры над проходом ------------------------------------------------ */

const CHANDELIER_GEO = (() => {
  const parts: THREE.BufferGeometry[] = [];

  const outer = new THREE.TorusGeometry(0.92, 0.035, 5, 26);
  outer.rotateX(Math.PI / 2);
  parts.push(outer);

  const inner = new THREE.TorusGeometry(0.5, 0.028, 5, 20);
  inner.rotateX(Math.PI / 2);
  inner.translate(0, 0.42, 0);
  parts.push(inner);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cup = new THREE.CylinderGeometry(0.07, 0.05, 0.13, 8);
    cup.translate(Math.cos(a) * 0.92, 0.09, Math.sin(a) * 0.92);
    parts.push(cup);

    const spoke = new THREE.BoxGeometry(0.02, 0.44, 0.02);
    spoke.translate(Math.cos(a) * 0.7, 0.24, Math.sin(a) * 0.7);
    parts.push(spoke);
  }

  return mergeGeoms(parts);
})();

const CHAIN_GEOMETRY = (() => {
  const g = new THREE.CylinderGeometry(0.014, 0.014, 1, 5);
  g.translate(0, 0.5, 0);
  return g;
})();

function Chandeliers() {
  const { chandeliers } = useDecorBudget();

  const parts = useMemo(() => {
    const body: InstanceItem[] = [];
    const chain: InstanceItem[] = [];
    const lamps: InstanceItem[] = [];
    const glow: InstanceItem[] = [];

    for (let i = 0; i < chandeliers; i++) {
      const t = 0.2 + (i / Math.max(chandeliers - 1, 1)) * 0.62;
      const base = floorPoint(t, 0);
      const p = new THREE.Vector3(base.x, base.y + 7.1, base.z);

      body.push({ p, s: 1.15 });
      chain.push({ p: new THREE.Vector3(p.x, p.y + 0.42, p.z), s: [1, 3.2, 1] });
      glow.push({
        p: new THREE.Vector3(base.x, base.y + 0.03, base.z),
        s: 9,
      });

      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        lamps.push({
          p: new THREE.Vector3(
            p.x + Math.cos(a) * 1.06,
            p.y + 0.24,
            p.z + Math.sin(a) * 1.06,
          ),
          s: 1.1,
        });
      }
    }

    return { body, chain, lamps, glow };
  }, [chandeliers]);

  if (!SHOW_LIGHTS) return null;

  return (
    <group>
      <InstancedGroup geometry={CHAIN_GEOMETRY} material={RAIL_MATERIAL} items={parts.chain} />
      <InstancedGroup geometry={CHANDELIER_GEO} material={GOLD_MATERIAL} items={parts.body} />
      <InstancedGroup geometry={BULB_GEOMETRY} material={BULB_MATERIAL} items={parts.lamps} />
      <InstancedGroup
        geometry={FLAT_PLANE_GEO}
        material={getGlowMaterial()}
        items={parts.glow}
        renderOrder={2}
      />
    </group>
  );
}

/* --- Банкетные столы и стулья ------------------------------------------- */

const TABLE_LINEN_GEO = (() => {
  const skirt = new THREE.CylinderGeometry(0.95, 1.08, 0.8, 18, 1, true);
  skirt.translate(0, 0.4, 0);
  const top = new THREE.CylinderGeometry(0.98, 0.98, 0.07, 18);
  top.translate(0, 0.83, 0);
  return mergeGeoms([skirt, top]);
})();

const TABLE_RING_GEO = (() => {
  const g = new THREE.TorusGeometry(0.99, 0.02, 5, 24);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0.86, 0);
  return g;
})();

const VASE_GEOMETRY = (() => {
  const stem = new THREE.CylinderGeometry(0.07, 0.11, 0.42, 10);
  stem.translate(0, 0.21, 0);
  const foot = new THREE.CylinderGeometry(0.14, 0.16, 0.05, 10);
  foot.translate(0, 0.025, 0);
  return mergeGeoms([stem, foot]);
})();

const BLOOM_GEOMETRY = new THREE.IcosahedronGeometry(0.3, 1);

const CHAIR_GEOMETRY = (() => {
  const parts: THREE.BufferGeometry[] = [];
  const leg = (x: number, z: number) => {
    const g = new THREE.BoxGeometry(0.055, 0.46, 0.055);
    g.translate(x, 0.23, z);
    return g;
  };
  parts.push(leg(-0.19, -0.17), leg(0.19, -0.17), leg(-0.19, 0.17), leg(0.19, 0.17));

  const seat = new THREE.BoxGeometry(0.46, 0.07, 0.44);
  seat.translate(0, 0.5, 0);
  parts.push(seat);

  const post = (x: number) => {
    const g = new THREE.BoxGeometry(0.05, 0.62, 0.05);
    g.translate(x, 0.84, -0.2);
    return g;
  };
  parts.push(post(-0.19), post(0.19));

  const rail = new THREE.BoxGeometry(0.45, 0.09, 0.055);
  rail.translate(0, 1.11, -0.2);
  parts.push(rail);

  const mid = new THREE.BoxGeometry(0.37, 0.05, 0.04);
  mid.translate(0, 0.87, -0.2);
  parts.push(mid);

  return mergeGeoms(parts);
})();

const LINEN_MATERIAL = new THREE.MeshLambertMaterial({
  color: LINEN,
  side: THREE.DoubleSide,
});
const CHAIR_MATERIAL = new THREE.MeshStandardMaterial({
  color: GOLD_SOFT,
  metalness: 0.6,
  roughness: 0.4,
});
const BLOOM_MATERIAL = new THREE.MeshLambertMaterial({
  color: '#ffffff',
  flatShading: true,
});
const GLASS_MATERIAL = new THREE.MeshStandardMaterial({
  color: '#eef0f2',
  metalness: 0.35,
  roughness: 0.22,
});

const BLOOM_TONES = ['#ffffff', LINEN, CREAM, '#f7f2e8'];

function BanquetTables() {
  const { tables, seats } = useDecorBudget();

  const parts = useMemo(() => {
    const cloth: InstanceItem[] = [];
    const ring: InstanceItem[] = [];
    const vase: InstanceItem[] = [];
    const bloom: InstanceItem[] = [];
    const chair: InstanceItem[] = [];

    for (let i = 0; i < tables; i++) {
      const t = 0.06 + rnd(i * 4.2) * 0.86;
      const side = i % 2 === 0 ? -1 : 1;
      const dist = 16 + rnd(i * 8.8) * 10;
      const base = floorPoint(t, side * dist, (rnd(i * 5.1) - 0.5) * 8);
      const s = 1.05 + rnd(i * 3.3) * 0.12;
      const at = (y: number) => new THREE.Vector3(base.x, base.y + y * s, base.z);

      cloth.push({ p: base, s });
      ring.push({ p: base, s });
      vase.push({ p: at(0.86), s });
      bloom.push({
        p: at(1.42),
        s: s * (0.85 + rnd(i * 9.1) * 0.3),
        r: rnd(i * 12.7) * Math.PI * 2,
        color: BLOOM_TONES[Math.floor(rnd(i * 16.3) * BLOOM_TONES.length)],
      });

      for (let k = 0; k < seats; k++) {
        const a = (k / seats) * Math.PI * 2 + rnd(i * 2.9);
        const cp = new THREE.Vector3(
          base.x + Math.cos(a) * 1.75 * s,
          base.y,
          base.z + Math.sin(a) * 1.75 * s,
        );
        chair.push({ p: cp, s, r: facing(base.x - cp.x, base.z - cp.z) });
      }
    }

    return { cloth, ring, vase, bloom, chair };
  }, [tables, seats]);

  if (!SHOW_TABLES) return null;

  return (
    <group>
      <InstancedGroup geometry={TABLE_LINEN_GEO} material={LINEN_MATERIAL} items={parts.cloth} />
      <InstancedGroup geometry={TABLE_RING_GEO} material={GOLD_MATERIAL} items={parts.ring} />
      <InstancedGroup geometry={VASE_GEOMETRY} material={GLASS_MATERIAL} items={parts.vase} />
      <InstancedGroup geometry={BLOOM_GEOMETRY} material={BLOOM_MATERIAL} items={parts.bloom} />
      <InstancedGroup geometry={CHAIR_GEOMETRY} material={CHAIR_MATERIAL} items={parts.chair} />
    </group>
  );
}

/* --- Топиарии в белых кашпо --------------------------------------------- */

const PLANTER_GEOMETRY = (() => {
  const pot = new THREE.CylinderGeometry(0.36, 0.27, 0.56, 12);
  pot.translate(0, 0.28, 0);
  const rim = new THREE.CylinderGeometry(0.4, 0.4, 0.08, 12);
  rim.translate(0, 0.56, 0);
  return mergeGeoms([pot, rim]);
})();

const STEM_GEOMETRY = (() => {
  const g = new THREE.CylinderGeometry(0.05, 0.065, 1, 6);
  g.translate(0, 0.5, 0);
  return g;
})();

const BALL_GEOMETRY = new THREE.IcosahedronGeometry(0.45, 1);
const CONE_GEOMETRY = (() => {
  const g = new THREE.ConeGeometry(0.38, 2, 8);
  g.translate(0, 1, 0);
  return g;
})();

const PLANTER_MATERIAL = new THREE.MeshLambertMaterial({ color: MARBLE });
const STEM_MATERIAL = new THREE.MeshLambertMaterial({ color: '#6b6f6c' });
const FOLIAGE_MATERIAL = new THREE.MeshLambertMaterial({
  color: '#ffffff',
  flatShading: true,
});

const FOLIAGE_TONES = [GREENERY, GREENERY_SOFT, '#4b544f', '#3a423e'];

function TopiaryGarden() {
  const { topiary } = useDecorBudget();

  const parts = useMemo(() => {
    const planter: InstanceItem[] = [];
    const stem: InstanceItem[] = [];
    const ball: InstanceItem[] = [];
    const cone: InstanceItem[] = [];

    for (let i = 0; i < topiary; i++) {
      const t = 0.02 + rnd(i * 3.7) * 0.94;
      const side = i % 2 === 0 ? -1 : 1;
      const dist = 11 + rnd(i * 9.1) * 5;
      const p = floorPoint(t, side * dist, (rnd(i * 5.9) - 0.5) * 5);
      const s = 0.95 + rnd(i * 12.3) * 0.5;
      const tone = FOLIAGE_TONES[Math.floor(rnd(i * 31.5) * FOLIAGE_TONES.length)];
      const at = (y: number) => new THREE.Vector3(p.x, p.y + y * s, p.z);

      planter.push({ p, s });

      if (rnd(i * 17.7) > 0.45) {
        stem.push({ p: at(0.56), s: [s, s * 1.1, s] });
        ball.push({ p: at(2.0), s: s * 1.05, r: rnd(i * 21.1) * Math.PI * 2, color: tone });
        ball.push({ p: at(1.35), s: s * 0.72, r: rnd(i * 23.3) * Math.PI * 2, color: tone });
      } else {
        cone.push({ p: at(0.6), s, r: rnd(i * 19.9) * Math.PI * 2, color: tone });
      }
    }

    return { planter, stem, ball, cone };
  }, [topiary]);

  return (
    <group>
      <InstancedGroup geometry={PLANTER_GEOMETRY} material={PLANTER_MATERIAL} items={parts.planter} />
      <InstancedGroup geometry={STEM_GEOMETRY} material={STEM_MATERIAL} items={parts.stem} />
      <InstancedGroup geometry={BALL_GEOMETRY} material={FOLIAGE_MATERIAL} items={parts.ball} />
      <InstancedGroup geometry={CONE_GEOMETRY} material={FOLIAGE_MATERIAL} items={parts.cone} />
    </group>
  );
}

/* --- Живая изгородь вдоль зала ------------------------------------------ */

const HEDGE_GEOMETRY = (() => {
  const g = new THREE.BoxGeometry(1.15, 0.62, 0.72);
  g.translate(0, 0.31, 0);
  return g;
})();

function HedgeBorder() {
  const { hedge } = useDecorBudget();

  const items = useMemo(() => {
    const list: InstanceItem[] = [];
    const perSide = Math.max(Math.floor(hedge / 2), 6);

    [-1, 1].forEach((sign) => {
      for (let i = 0; i < perSide; i++) {
        const t = 0.02 + (i / (perSide - 1)) * 0.96;
        const { tangent } = getRouteFrame(t);
        list.push({
          p: floorPoint(t, sign * 8.6),
          s: [1, 0.85 + rnd(i * 6.1) * 0.35, 1],
          r: facing(tangent.x, tangent.z),
          color: FOLIAGE_TONES[Math.floor(rnd(i * 11.3) * FOLIAGE_TONES.length)],
        });
      }
    });

    return list;
  }, [hedge]);

  if (!SHOW_HEDGE) return null;

  return (
    <InstancedGroup
      geometry={HEDGE_GEOMETRY}
      material={FOLIAGE_MATERIAL}
      items={items}
    />
  );
}

/* --- Лепестки на дорожке ------------------------------------------------ */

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
  opacity: 0.92,
});

const PETAL_TONES = ['#ffffff', CREAM, GOLD_SOFT, '#f0eae0'];

function AislePetals() {
  const { petals } = useDecorBudget();

  const items = useMemo(() => {
    const list: InstanceItem[] = [];
    for (let i = 0; i < petals; i++) {
      const t = 0.03 + rnd(i * 4.1) * 0.94;
      const p = floorPoint(t, (rnd(i * 7.3) - 0.5) * 4.4);
      p.y += 0.05;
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
      renderOrder={1}
    />
  );
}

/* --- Золотая окантовка дорожки ------------------------------------------ */

function AisleEdging({ width = 2.34 }: { width?: number }) {
  const geometries = useMemo(
    () =>
      [-1, 1].map((sign) => {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 90; i++) {
          const p = floorPoint(i / 90, sign * width);
          p.y += 0.045;
          pts.push(p);
        }
        return new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(pts),
          110,
          0.028,
          4,
          false,
        );
      }),
    [width],
  );

  return (
    <group>
      {geometries.map((g, i) => (
        <mesh key={i} geometry={g} material={RAIL_MATERIAL} />
      ))}
    </group>
  );
}

/* --- Декор возле табличек ------------------------------------------------ */

const D_PLINTH_GEO = (() => {
  const g = new THREE.BoxGeometry(0.82, 0.2, 0.82);
  g.translate(0, 0.1, 0);
  return g;
})();

const D_COLUMN_GEO = (() => {
  const shaft = new THREE.CylinderGeometry(0.24, 0.32, 1.5, 12);
  shaft.translate(0, 0.75, 0);
  const cap = new THREE.CylinderGeometry(0.34, 0.26, 0.14, 12);
  cap.translate(0, 1.57, 0);
  return mergeGeoms([shaft, cap]);
})();

const D_URN_GEO = (() => {
  const bowl = new THREE.CylinderGeometry(0.52, 0.28, 0.42, 14);
  bowl.translate(0, 0.21, 0);
  const lip = new THREE.TorusGeometry(0.52, 0.03, 5, 20);
  lip.rotateX(Math.PI / 2);
  lip.translate(0, 0.42, 0);
  return mergeGeoms([bowl, lip]);
})();

const D_CANDELABRA_GEO = (() => {
  const parts: THREE.BufferGeometry[] = [];
  const foot = new THREE.CylinderGeometry(0.3, 0.36, 0.1, 14);
  foot.translate(0, 0.05, 0);
  parts.push(foot);

  const stem = new THREE.CylinderGeometry(0.055, 0.075, 1.6, 10);
  stem.translate(0, 0.9, 0);
  parts.push(stem);

  const knot = new THREE.SphereGeometry(0.11, 10, 8);
  knot.translate(0, 0.95, 0);
  parts.push(knot);

  const tray = new THREE.TorusGeometry(0.42, 0.03, 5, 20);
  tray.rotateX(Math.PI / 2);
  tray.translate(0, 1.68, 0);
  parts.push(tray);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const arm = new THREE.TorusGeometry(0.21, 0.026, 5, 14, Math.PI);
    arm.rotateY(-a);
    arm.translate(Math.cos(a) * 0.21, 1.68, Math.sin(a) * 0.21);
    parts.push(arm);

    const cup = new THREE.CylinderGeometry(0.075, 0.055, 0.12, 8);
    cup.translate(Math.cos(a) * 0.42, 1.74, Math.sin(a) * 0.42);
    parts.push(cup);
  }

  return mergeGeoms(parts);
})();

const D_CANDLE_GEO = (() => {
  const g = new THREE.CylinderGeometry(0.05, 0.055, 0.62, 8);
  g.translate(0, 0.31, 0);
  return g;
})();

const D_FLAME_GEO = new THREE.SphereGeometry(0.075, 8, 6);

const CANDLE_WAX_MATERIAL = new THREE.MeshLambertMaterial({ color: '#fbf7ee' });
const FLAME_MATERIAL = new THREE.MeshBasicMaterial({ color: BULB });

function WaypointDecor() {
  const { offsetScale } = useResponsive();

  const parts = useMemo(() => {
    const plinth: InstanceItem[] = [];
    const column: InstanceItem[] = [];
    const urn: InstanceItem[] = [];
    const bloom: InstanceItem[] = [];
    const planter: InstanceItem[] = [];
    const ball: InstanceItem[] = [];
    const candelabra: InstanceItem[] = [];
    const candle: InstanceItem[] = [];
    const flame: InstanceItem[] = [];
    const glow: InstanceItem[] = [];

    let n = 0;

    WAYPOINTS.forEach((wp, wi) => {
      if (wp.id === 'finale') return;

      const { tangent } = getRouteFrame(wp.t);
      const rotY = facing(-tangent.x, -tangent.z);
      const lateral = Math.max((wp.offset ?? 0) * offsetScale + 2.1, 3.4);

      [-1, 1].forEach((sign) => {
        const p = floorPoint(wp.t, sign * lateral, (rnd(n * 6.3) - 0.5) * 1.6);
        const type = (wi + (sign > 0 ? 1 : 0)) % 3;
        const s = 0.92 + rnd(n * 4.7) * 0.18;
        const at = (y: number) => new THREE.Vector3(p.x, p.y + y * s, p.z);

        plinth.push({ p, s, r: rotY });

        if (type === 0) {
          column.push({ p: at(0.2), s, r: rotY });
          urn.push({ p: at(1.72), s, r: rotY });
          bloom.push({
            p: at(2.36),
            s: s * (1.1 + rnd(n * 9.1) * 0.3),
            r: rnd(n * 12.7) * Math.PI * 2,
            color: BLOOM_TONES[Math.floor(rnd(n * 16.3) * BLOOM_TONES.length)],
          });
        } else if (type === 1) {
          planter.push({ p: at(0.2), s: s * 1.15, r: rotY });
          ball.push({
            p: at(1.5),
            s: s * 1.25,
            r: rnd(n * 8.3) * Math.PI * 2,
            color: FOLIAGE_TONES[Math.floor(rnd(n * 14.9) * FOLIAGE_TONES.length)],
          });
        } else {
          candelabra.push({ p: at(0.2), s, r: rotY });
          glow.push({
            p: new THREE.Vector3(p.x, p.y + 0.04, p.z),
            s: 4.5,
          });
          for (let k = 0; k < 3; k++) {
            const a = (k / 3) * Math.PI * 2;
            const cx = p.x + Math.cos(a) * 0.42 * s;
            const cz = p.z + Math.sin(a) * 0.42 * s;
            const cy = p.y + 1.99 * s;
            candle.push({ p: new THREE.Vector3(cx, cy, cz), s });
            flame.push({ p: new THREE.Vector3(cx, cy + 0.68 * s, cz), s: s * 1.1 });
          }
        }

        n++;
      });
    });

    return {
      plinth, column, urn, bloom, planter, ball,
      candelabra, candle, flame, glow,
    };
  }, [offsetScale]);

  return (
    <group>
      <InstancedGroup geometry={D_PLINTH_GEO} material={PLANTER_MATERIAL} items={parts.plinth} />
      <InstancedGroup geometry={D_COLUMN_GEO} material={PLANTER_MATERIAL} items={parts.column} />
      <InstancedGroup geometry={D_URN_GEO} material={PLANTER_MATERIAL} items={parts.urn} />
      <InstancedGroup geometry={BLOOM_GEOMETRY} material={BLOOM_MATERIAL} items={parts.bloom} />
      <InstancedGroup geometry={PLANTER_GEOMETRY} material={PLANTER_MATERIAL} items={parts.planter} />
      <InstancedGroup geometry={BALL_GEOMETRY} material={FOLIAGE_MATERIAL} items={parts.ball} />
      <InstancedGroup geometry={D_CANDELABRA_GEO} material={GOLD_MATERIAL} items={parts.candelabra} />
      <InstancedGroup geometry={D_CANDLE_GEO} material={CANDLE_WAX_MATERIAL} items={parts.candle} />
      <InstancedGroup geometry={D_FLAME_GEO} material={FLAME_MATERIAL} items={parts.flame} />
      <InstancedGroup
        geometry={FLAT_PLANE_GEO}
        material={getGlowMaterial()}
        items={parts.glow}
        renderOrder={2}
      />
    </group>
  );
}

/* --- Флористика внутри waypoint'ов -------------------------------------- */
/* Материалы инлайновые: applyOpacity мутирует их, общие ломать нельзя.     */

const CLUSTER_GEOMETRY = (() => {
  const bloom = (x: number, y: number, z: number, r: number) => {
    const g = new THREE.IcosahedronGeometry(r, 0);
    g.translate(x, y, z);
    return g;
  };
  return mergeGeoms([
    bloom(0, 0, 0, 0.17),
    bloom(0.19, 0.09, 0.03, 0.12),
    bloom(-0.16, 0.11, -0.02, 0.11),
    bloom(0.05, -0.15, 0.02, 0.1),
  ]);
})();

const LEAF_GEOMETRY = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.13, 0.1, 0, 0.42);
  s.quadraticCurveTo(-0.13, 0.1, 0, 0);
  return new THREE.ShapeGeometry(s, 6);
})();

function FlowerCluster({
  position,
  scale = 1,
  rotation = 0,
  tone = '#ffffff',
  leaf = GREENERY_SOFT,
}: {
  position: [number, number, number];
  scale?: number;
  rotation?: number;
  tone?: string;
  leaf?: string;
}) {
  return (
    <group position={position} scale={scale} rotation={[0, 0, rotation]}>
      <mesh geometry={LEAF_GEOMETRY} position={[-0.2, -0.05, -0.02]} rotation={[0, 0, 1.1]}>
        <meshLambertMaterial color={leaf} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={LEAF_GEOMETRY} position={[0.2, -0.05, -0.02]} rotation={[0, 0, -1.1]}>
        <meshLambertMaterial color={leaf} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={CLUSTER_GEOMETRY}>
        <meshLambertMaterial color={tone} flatShading />
      </mesh>
    </group>
  );
}

function PlaqueSprig({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh>
        <planeGeometry args={[1.5, 0.012]} />
        <meshStandardMaterial color={GOLD_SOFT} metalness={0.7} roughness={0.4} />
      </mesh>
      <FlowerCluster position={[0, 0.02, 0.02]} scale={0.62} />
      <FlowerCluster position={[-0.42, -0.02, 0.01]} scale={0.4} tone={CREAM} />
      <FlowerCluster position={[0.42, -0.02, 0.01]} scale={0.4} tone={CREAM} />
    </group>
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

      <Suspense fallback={null}>
        <SkyScene />
      </Suspense>

      {/* зал */}
      <BanquetFloor />
      <HallDrapery />
      <BanquetTables />
      <TopiaryGarden />
      <HedgeBorder />

      {/* дорожка */}
      <AislePath />
      <AisleEdging />
      <AislePetals />
      <ColumnGate />
      <AisleCandles />
      <WaypointDecor />

      {/* свет */}
      <StringLights />
      <Chandeliers />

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

    const [lowPower] = useState(
      () =>
        typeof window !== 'undefined' &&
        (window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4),
    );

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
          dpr={lowPower ? [1, 1.25] : [1, 1.6]}
          gl={{
            antialias: !lowPower,
            powerPreference: 'high-performance',
            stencil: false,
          }}
          performance={{ min: 0.5 }}
        >
          <color attach="background" args={['#ffffff']} />
          <fog attach="fog" args={['#ffffff', 70, 240]} />

          <ambientLight intensity={0.72} />
          <hemisphereLight args={['#ffffff', '#c9ccd0', 0.65]} />
          <directionalLight position={[8, 14, 8]} intensity={1.15} color="#fff6e8" />
          <directionalLight position={[-7, 6, -9]} intensity={0.45} color="#eef2f6" />

          <ScrollContext.Provider value={scrollState}>
            <SceneContents />
          </ScrollContext.Provider>
        </Canvas>

        <div
          className="pointer-events-none absolute inset-0 bg-white"
          style={{
            opacity: (() => {
              const p = Math.min(progressPercent / 0.07, 1);
              return 1 - p * p * (3 - 2 * p);
            })(),
            transition: 'opacity 140ms linear',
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