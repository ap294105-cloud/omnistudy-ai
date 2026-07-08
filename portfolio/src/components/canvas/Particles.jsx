import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Points, PointMaterial } from '@react-three/drei';
import { useAppStore } from '../../store/useAppStore';
import { sceneConfig, mobileOverrides } from '../../config/theme';

export default function Particles() {
  const pointsRef = useRef();
  const isMobile = useAppStore((s) => s.isMobile);

  const config = isMobile
    ? { ...sceneConfig.particles, ...mobileOverrides.particles }
    : sceneConfig.particles;

  const positions = useMemo(() => {
    const pos = new Float32Array(config.count * 3);
    for (let i = 0; i < config.count; i++) {
      const i3 = i * 3;
      // Spherical distribution with random radius
      const radius = Math.random() * config.spread;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i3] = radius * Math.sin(phi) * Math.cos(theta);
      pos[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      pos[i3 + 2] = radius * Math.cos(phi);
    }
    return pos;
  }, [config.count, config.spread]);

  useFrame((state, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.02;
      pointsRef.current.rotation.x += delta * 0.01;
    }
  });

  return (
    <Points
      ref={pointsRef}
      positions={positions}
      stride={3}
      frustumCulled={false}
    >
      <PointMaterial
        transparent
        color={config.color}
        size={config.size}
        sizeAttenuation
        depthWrite={false}
        opacity={config.opacity}
        toneMapped={false}
      />
    </Points>
  );
}
