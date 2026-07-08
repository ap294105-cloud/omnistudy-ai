import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Preload, AdaptiveDpr } from '@react-three/drei';
import CameraRig from './CameraRig';
import HeroModel from './HeroModel';
import Particles from './Particles';
import Effects from './Effects';
import { useAppStore } from '../../store/useAppStore';

export default function Scene() {
  const isMobile = useAppStore((s) => s.isMobile);

  return (
    <div className="scene-container">
      <Canvas
        camera={{ position: [0, 0, 8], fov: 45, near: 0.1, far: 100 }}
        dpr={[1, isMobile ? 1.5 : 2]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      >
        <Suspense fallback={null}>
          <CameraRig />
          <ambientLight intensity={0.3} />
          <directionalLight
            position={[5, 5, 5]}
            intensity={1.5}
            color="#e0d6ff"
          />
          <pointLight position={[-5, 3, -3]} intensity={2} color="#6C63FF" />
          <pointLight position={[5, -2, 3]} intensity={1.5} color="#4a3fcf" />
          <HeroModel />
          <Particles />
          {!isMobile && <Effects />}
          <AdaptiveDpr pixelated />
          <Preload all />
        </Suspense>
      </Canvas>
    </div>
  );
}
