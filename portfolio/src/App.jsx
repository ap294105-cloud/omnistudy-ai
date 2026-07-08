import SmoothScroll from './components/layout/SmoothScroll';
import Scene from './components/canvas/Scene';
import Navbar from './components/ui/Navbar';
import Loader from './components/ui/Loader';
import Hero from './sections/Hero';
import About from './sections/About';
import Projects from './sections/Projects';
import Experience from './sections/Experience';
import Donate from './sections/Donate';
import Contact from './sections/Contact';
import { useScrollProgress } from './hooks/useScrollProgress';
import { useMobileDetect } from './hooks/useMediaQuery';
import { useAppStore } from './store/useAppStore';

function AppContent() {
  useScrollProgress();
  useMobileDetect();
  const isLoaded = useAppStore((s) => s.isLoaded);

  return (
    <>
      <Loader />
      {isLoaded && (
        <>
          <Scene />
          <Navbar />
          <SmoothScroll>
            <main>
              <Hero />
              <About />
              <Projects />
              <Experience />
              <Donate />
              <Contact />
            </main>
          </SmoothScroll>
        </>
      )}
    </>
  );
}

export default function App() {
  return <AppContent />;
}
