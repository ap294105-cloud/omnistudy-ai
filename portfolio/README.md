# 3D Developer Portfolio

Interactive 3D developer portfolio built with React 19, React Three Fiber, Three.js, GSAP ScrollTrigger, Lenis smooth scrolling, Motion, Zustand, and Tailwind CSS.

## Key Modules

| Directory / File | Purpose |
| --- | --- |
| `src/components/canvas/` | 3D scene (`Scene.jsx`, `HeroModel.jsx`, `Particles.jsx`, `CameraRig.jsx`, `Effects.jsx`) |
| `src/sections/` | Page sections (`Hero`, `About`, `Projects`, `Experience`, `Donate`, `Contact`) |
| `src/config/site.js` | Profile bio, skills, project cards, experience entries, and navigation links |
| `src/config/camera.js` | Per-section 3D camera keyframes and smoothing settings |
| `src/config/theme.js` | 3D scene material, lighting, and mobile particle overrides |
| `src/store/useAppStore.js` | Zustand store tracking loading state, active section, scroll progress, and mobile viewport |
| `src/hooks/` | `useScrollProgress.js` (GSAP ScrollTrigger sync) and `useMediaQuery.js` |

## Customization

Edit `src/config/site.js` to update bio, skills, projects, experience, and social links. Adjust 3D camera positions and scene aesthetics in `src/config/camera.js` and `src/config/theme.js`.

## Scripts

```bash
npm install      # Install dependencies
npm run dev      # Start Vite dev server
npm run lint     # Run oxlint across src/
npm run build    # Build production bundle to dist/
npm run preview  # Preview production build locally
```
