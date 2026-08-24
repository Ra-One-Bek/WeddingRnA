// App.tsx
import { Suspense, lazy, useEffect, useState } from 'react';
import SplashScreen, { type SplashChoice } from './components/SplashScreen';
import Hero from './components/Hero';
import Invitation from './components/Invitation';
import Countdown from './components/Countdown';
import EventDetails from './components/EventDetails';
import Wishes from './components/Wishes';
import RSVP from './components/RSVP';
import Footer from './components/Footer';
import MusicPlayer from './components/MusicPlayer';

const WeddingRouteScene = lazy(() => import('./components/WeddingRouteScene'));

const STORAGE_KEY = 'nextlvl-wedding-mode';

export default function App() {
  const [mode, setMode] = useState<SplashChoice | null>(() => {
    if (typeof window === 'undefined') return null;
    const saved = sessionStorage.getItem(STORAGE_KEY);
    return saved === 'classic' || saved === 'immersive' ? saved : null;
  });

  const handleChoose = (choice: SplashChoice) => {
    sessionStorage.setItem(STORAGE_KEY, choice);
    setMode(choice);
  };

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
      <Wishes />
      <RSVP />
      <Countdown />
      <Footer />
      <MusicPlayer />
    </main>
  );
}