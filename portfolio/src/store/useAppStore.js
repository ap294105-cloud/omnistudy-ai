import { create } from 'zustand';

export const useAppStore = create((set) => ({
  // Loading state
  isLoaded: false,
  setLoaded: () => set({ isLoaded: true }),

  // Active section for navigation highlighting
  activeSection: 'hero',
  setActiveSection: (section) => set({ activeSection: section }),

  // Scroll progress per section (0-1), updated by GSAP ScrollTrigger
  scrollProgress: {
    hero: 0,
    about: 0,
    projects: 0,
    experience: 0,
    donate: 0,
    contact: 0,
  },
  setScrollProgress: (section, progress) =>
    set((state) => ({
      scrollProgress: { ...state.scrollProgress, [section]: progress },
    })),

  // Mobile detection
  isMobile: false,
  setMobile: (val) => set({ isMobile: val }),
}));
