// App.tsx
import {
  lazy,
  Suspense,
  useEffect,
  useState,
} from "react";
import {
  BrowserRouter,
  Route,
  Routes,
} from "react-router-dom";

import SplashScreen from "./components/SplashScreen";
import Hero from "./components/Hero";
import Invitation from "./components/Invitation";
import Countdown from "./components/Countdown";
import EventDetails from "./components/EventDetails";
import RSVP from "./components/RSVP";
import Footer from "./components/Footer";
import MusicPlayer from "./components/MusicPlayer";

const WeddingRouteScene = lazy(
  () => import("./components/WeddingRouteScene"),
);

const AdminPage = lazy(
  () => import("./pages/AdminPage"),
);

export default function App() {
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#2d2e30] text-[#f3eee5]">
            Жүктелуде...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<WeddingPage />} />

          <Route
            path="/admin"
            element={<AdminPage />}
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

function WeddingPage() {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (entered) return;

    const connection = (
      navigator as {
        connection?: {
          saveData?: boolean;
        };
      }
    ).connection;

    if (connection?.saveData) return;

    const timer = window.setTimeout(() => {
      void import("./components/WeddingRouteScene");
    }, 600);

    return () => {
      window.clearTimeout(timer);
    };
  }, [entered]);

  useEffect(() => {
    document.body.style.overflow = entered
      ? ""
      : "hidden";

    return () => {
      document.body.style.overflow = "";
    };
  }, [entered]);

  if (!entered) {
    return (
      <SplashScreen
        onEnter={() => setEntered(true)}
      />
    );
  }

  return (
    <main className="w-full bg-white">
      <Hero />

      <Suspense
        fallback={
          <div className="h-screen w-full bg-white" />
        }
      >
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

function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#2d2e30] px-6 text-center text-[#f3eee5]">
      <p className="text-xs uppercase tracking-[0.35em] text-[#bdb5a8]">
        404
      </p>

      <h1 className="mt-5 font-serif text-4xl">
        Бет табылмады
      </h1>

      <a
        href="/"
        className="mt-8 border border-[#d5cec2]/40 px-6 py-3 text-xs uppercase tracking-[0.2em] transition hover:bg-[#d5cec2] hover:text-[#242526]"
      >
        Басты бетке оралу
      </a>
    </main>
  );
}