import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial } from '@react-three/drei';
import { useAppStore } from '../../store/useAppStore';
import { sceneConfig } from '../../config/theme';

export default function HeroModel() {
  const mainRef = useRef();
  const wireRef = useRef();
  const ringRef1 = useRef();
  const ringRef2 = useRef();
  const { heroModel } = sceneConfig;

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (mainRef.current) {
      // Continuous gentle rotation + scroll-boosted rotation
      mainRef.current.rotation.y += delta * heroModel.rotationSpeed;
      mainRef.current.rotation.x = Math.sin(t * 0.3) * 0.1;
      mainRef.current.rotation.z = Math.cos(t * 0.2) * 0.05;
    }

    if (wireRef.current) {
      wireRef.current.rotation.y -= delta * heroModel.rotationSpeed * 0.5;
      wireRef.current.rotation.x = Math.cos(t * 0.2) * 0.08;
    }

    // Orbital rings
    if (ringRef1.current) {
      ringRef1.current.rotation.x = t * 0.3;
      ringRef1.current.rotation.y = t * 0.15;
    }
    if (ringRef2.current) {
      ringRef2.current.rotation.x = t * 0.2 + Math.PI / 3;
      ringRef2.current.rotation.z = t * 0.25;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
      <group>
        {/* Main torus knot */}
        <mesh ref={mainRef}>
          <torusKnotGeometry args={[1, 0.35, 256, 64, 2, 3]} />
          <MeshDistortMaterial
            color={heroModel.color}
            emissive={heroModel.emissiveColor}
            emissiveIntensity={heroModel.emissiveIntensity}
            metalness={heroModel.metalness}
            roughness={heroModel.roughness}
            distort={0.15}
            speed={2}
            toneMapped={false}
          />
        </mesh>

        {/* Wireframe overlay */}
        <mesh ref={wireRef}>
          <torusKnotGeometry args={[1.02, 0.36, 128, 32, 2, 3]} />
          <meshBasicMaterial
            color={heroModel.wireframeColor}
            wireframe
            transparent
            opacity={heroModel.wireframeOpacity}
          />
        </mesh>

        {/* Orbital ring 1 */}
        <mesh ref={ringRef1}>
          <torusGeometry args={[2.5, 0.008, 16, 100]} />
          <meshBasicMaterial
            color="#6C63FF"
            transparent
            opacity={0.4}
            toneMapped={false}
          />
        </mesh>

        {/* Orbital ring 2 */}
        <mesh ref={ringRef2}>
          <torusGeometry args={[2.8, 0.006, 16, 100]} />
          <meshBasicMaterial
            color="#8b83ff"
            transparent
            opacity={0.25}
            toneMapped={false}
          />
        </mesh>
      </group>
    </Float>
  );
}
