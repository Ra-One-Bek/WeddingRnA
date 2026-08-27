// App.tsx
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import SplashScreen, { type SplashChoice } from './components/SplashScreen';
import Hero from './components/Hero';
import Invitation from './components/Invitation';
import Countdown from './components/Countdown';
import EventDetails from './components/EventDetails';
import RSVP from './components/RSVP';
import Footer from './components/Footer';
import MusicPlayer from './components/MusicPlayer';
import { startWeddingAudio, armAutoplayFallback } from './lib/Weddingaudio';

const WeddingRouteScene = lazy(() => import('./components/WeddingRouteScene'));

const STORAGE_KEY = 'nextlvl-wedding-mode';

export default function App() {
  const [mode, setMode] = useState<SplashChoice | null>(() => {
    if (typeof window === 'undefined') return null;
    const saved = sessionStorage.getItem(STORAGE_KEY);
    return saved === 'classic' || saved === 'immersive' ? saved : null;
  });

  // Страница открылась уже с выбранным режимом — значит была перезагрузка
  // и жеста пользователя не было.
  const restored = useRef(mode !== null);

  const handleChoose = (choice: SplashChoice) => {
    // Синхронно, пока жест ещё действует. Ни одного await до этой строки.
    void startWeddingAudio();

    sessionStorage.setItem(STORAGE_KEY, choice);
    setMode(choice);
  };

  useEffect(() => {
    if (!restored.current) return;
    return armAutoplayFallback();
  }, []);

  useEffect(() => {
    document.body.style.overflow = mode ? '' : 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mode]);

  if (!mode) {
    return <SplashScreen onChoose={handleChoose} />;
  }

  return (
    <main className="w-full bg-white">
      <Hero />

      {mode === 'immersive' && (
        <Suspense fallback={<div className="h-screen w-full bg-white" />}>
          <WeddingRouteScene />
        </Suspense>
      )}

      <Invitation />
      <EventDetails />
      <RSVP />
      <Countdown />
      <Footer />
      <MusicPlayer />
    </main>
  );
}