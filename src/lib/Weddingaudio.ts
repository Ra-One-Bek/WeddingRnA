/**
 * Синглтон фоновой музыки.
 *
 * Почему не <audio> внутри компонента:
 * браузер разрешает play() только внутри жеста пользователя. Компонент
 * MusicPlayer монтируется уже после клика по сплэшу, поэтому играть
 * должен объект, живущий вне React — тогда его можно запустить прямо
 * в обработчике клика.
 */

const TRACK_SRC = '/audio/sumerki.mp3';
const VOLUME = 0.45;
const FADE_MS = 1800;

export type AudioStatus = {
  /** Трек играет прямо сейчас. */
  playing: boolean;
  /** play() отклонён браузером — нужен жест пользователя. */
  blocked: boolean;
  /** Текст ошибки для UI (пустая строка — ошибок нет). */
  error: string;
};

let el: HTMLAudioElement | null = null;
let state: AudioStatus = { playing: false, blocked: false, error: '' };
let fadeFrame = 0;
let armed = false;

const listeners = new Set<(s: AudioStatus) => void>();

function emit(patch: Partial<AudioStatus>) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
}

function getAudio() {
  if (typeof window === 'undefined') return null;
  if (el) return el;

  el = new Audio();
  el.src = TRACK_SRC;
  el.loop = true;
  el.preload = 'auto';
  el.volume = 0;
  el.setAttribute('playsinline', '');

  el.addEventListener('play', () =>
    emit({ playing: true, blocked: false, error: '' }),
  );
  el.addEventListener('pause', () => emit({ playing: false }));
  el.addEventListener('error', () =>
    emit({ playing: false, error: 'Музыка файлы табылмады' }),
  );

  return el;
}

function fadeTo(target: number, ms = FADE_MS) {
  const a = getAudio();
  if (!a) return;

  cancelAnimationFrame(fadeFrame);
  const from = a.volume;
  const start = performance.now();

  const step = (now: number) => {
    const k = Math.min((now - start) / ms, 1);
    a.volume = Math.max(0, Math.min(1, from + (target - from) * k));
    if (k < 1) fadeFrame = requestAnimationFrame(step);
    else if (target === 0) a.pause();
  };

  fadeFrame = requestAnimationFrame(step);
}

/**
 * Запуск музыки. Вызывать СИНХРОННО внутри обработчика клика —
 * любой await до этого вызова сжигает жест, и браузер откажет.
 */
export function startWeddingAudio(): Promise<boolean> {
  const a = getAudio();
  if (!a) return Promise.resolve(false);
  if (!a.paused) return Promise.resolve(true);

  a.volume = 0;
  const p = a.play();

  // Старые браузеры возвращают undefined вместо промиса.
  if (!p) {
    fadeTo(VOLUME);
    return Promise.resolve(true);
  }

  return p
    .then(() => {
      fadeTo(VOLUME);
      return true;
    })
    .catch(() => {
      emit({ blocked: true });
      return false;
    });
}

/**
 * Запасной путь: страницу перезагрузили, жеста не было.
 * Ждём первое касание или нажатие клавиши.
 *
 * scroll в список не входит: в Chrome прокрутка не считается
 * user activation, play() всё равно будет отклонён.
 */
export function armAutoplayFallback() {
  if (typeof window === 'undefined' || armed) return () => {};
  armed = true;

  const events = ['pointerdown', 'touchend', 'keydown', 'click'] as const;

  const off = () => {
    events.forEach((e) => window.removeEventListener(e, go));
    armed = false;
  };

  const go = () => {
    void startWeddingAudio().then((ok) => {
      if (ok) off();
    });
  };

  events.forEach((e) => window.addEventListener(e, go, { passive: true }));
  return off;
}

export function toggleWeddingAudio() {
  const a = getAudio();
  if (!a) return;

  if (a.paused) {
    a.volume = 0;
    const p = a.play();
    if (!p) {
      fadeTo(VOLUME);
      return;
    }
    p.then(() => fadeTo(VOLUME)).catch(() =>
      emit({ blocked: true, error: 'Музыканы қосу мүмкін болмады' }),
    );
  } else {
    emit({ playing: false });
    fadeTo(0, 600);
  }
}

export function subscribeAudio(fn: (s: AudioStatus) => void) {
  listeners.add(fn);
  fn(state);
  return () => {
    listeners.delete(fn);
  };
}