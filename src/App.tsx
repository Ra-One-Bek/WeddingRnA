// App.tsx
import { Suspense, lazy, useEffect, useState } from 'react';
import SplashScreen from './components/SplashScreen';
import Hero from './components/Hero';
import Invitation from './components/Invitation';
import Countdown from './components/Countdown';
import EventDetails from './components/EventDetails';
import RSVP from './components/RSVP';
import Footer from './components/Footer';
import MusicPlayer from './components/MusicPlayer';

const WeddingRouteScene = lazy(() => import('./components/WeddingRouteScene'));

export default function App() {
  // Сплэш показывается при каждой загрузке — ничего не запоминаем.
  const [entered, setEntered] = useState(false);

  // Пока идёт пролёт сквозь облака, тянем тяжёлый чанк 3D-сцены.
  useEffect(() => {
    if (entered) return;

    const conn = (navigator as { connection?: { saveData?: boolean } })
      .connection;
    if (conn?.saveData) return;

    const timer = window.setTimeout(() => {
      void import('./components/WeddingRouteScene');
    }, 600);

    return () => window.clearTimeout(timer);
  }, [entered]);

  useEffect(() => {
    document.body.style.overflow = entered ? '' : 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [entered]);

  if (!entered) {
    return <SplashScreen onEnter={() => setEntered(true)} />;
  }

  return (
    <main className="w-full bg-white">
      <Hero />

      <Suspense fallback={<div className="h-screen w-full bg-white" />}>
        <WeddingRouteScene />
      </Suspense>

      <Invitation />
      <EventDetails />
      <RSVP />
      <Countdown />
      <Footer />
      <MusicPlayer />
    </main>
  );
}