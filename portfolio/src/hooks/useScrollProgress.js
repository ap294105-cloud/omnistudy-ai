import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useAppStore } from '../store/useAppStore';

gsap.registerPlugin(ScrollTrigger);

const sections = ['hero', 'about', 'projects', 'experience', 'donate', 'contact'];

export function useScrollProgress() {
  const setScrollProgress = useAppStore((s) => s.setScrollProgress);
  const setActiveSection = useAppStore((s) => s.setActiveSection);

  useEffect(() => {
    const triggers = [];

    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      sections.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;

        const trigger = ScrollTrigger.create({
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            setScrollProgress(id, self.progress);
          },
          onEnter: () => setActiveSection(id),
          onEnterBack: () => setActiveSection(id),
        });
        triggers.push(trigger);
      });
    }, 100);

    return () => {
      clearTimeout(timer);
      triggers.forEach((t) => t.kill());
    };
  }, [setScrollProgress, setActiveSection]);
}
