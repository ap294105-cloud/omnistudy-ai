import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import { cameraKeyframes, cameraSmoothing } from '../../config/camera';

const sections = ['hero', 'about', 'projects', 'experience', 'donate', 'contact'];
const tempVec = new THREE.Vector3();
const tempTarget = new THREE.Vector3();

export default function CameraRig() {
  const { camera } = useThree();
  const currentTarget = useRef(new THREE.Vector3(0, 0, 0));

  useFrame((state, delta) => {
    const scrollProgress = useAppStore.getState().scrollProgress;

    // Determine which section we're closest to
    let dominantSection = 'hero';
    let maxProgress = 0;

    for (const section of sections) {
      const p = scrollProgress[section] || 0;
      // Section is most visible when progress is around 0.5
      const visibility = 1 - Math.abs(p - 0.5) * 2;
      if (visibility > maxProgress) {
        maxProgress = visibility;
        dominantSection = section;
      }
    }

    // Get current and target keyframe
    const currentIdx = sections.indexOf(dominantSection);
    const nextIdx = Math.min(currentIdx + 1, sections.length - 1);
    const currentKey = cameraKeyframes[sections[currentIdx]];
    const nextKey = cameraKeyframes[sections[nextIdx]];

    // Calculate transition progress within the dominant section
    const sectionProgress = scrollProgress[dominantSection] || 0;

    // Interpolate between current and next section camera positions
    const targetPos = tempVec.set(
      THREE.MathUtils.lerp(
        currentKey.position[0],
        nextKey.position[0],
        sectionProgress
      ),
      THREE.MathUtils.lerp(
        currentKey.position[1],
        nextKey.position[1],
        sectionProgress
      ),
      THREE.MathUtils.lerp(
        currentKey.position[2],
        nextKey.position[2],
        sectionProgress
      )
    );

    const lookTarget = tempTarget.set(
      THREE.MathUtils.lerp(
        currentKey.target[0],
        nextKey.target[0],
        sectionProgress
      ),
      THREE.MathUtils.lerp(
        currentKey.target[1],
        nextKey.target[1],
        sectionProgress
      ),
      THREE.MathUtils.lerp(
        currentKey.target[2],
        nextKey.target[2],
        sectionProgress
      )
    );

    // Smooth camera movement using damp (frame-rate independent)
    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      targetPos.x,
      cameraSmoothing,
      delta
    );
    camera.position.y = THREE.MathUtils.damp(
      camera.position.y,
      targetPos.y,
      cameraSmoothing,
      delta
    );
    camera.position.z = THREE.MathUtils.damp(
      camera.position.z,
      targetPos.z,
      cameraSmoothing,
      delta
    );

    // Smooth lookAt target
    currentTarget.current.x = THREE.MathUtils.damp(
      currentTarget.current.x,
      lookTarget.x,
      cameraSmoothing,
      delta
    );
    currentTarget.current.y = THREE.MathUtils.damp(
      currentTarget.current.y,
      lookTarget.y,
      cameraSmoothing,
      delta
    );
    currentTarget.current.z = THREE.MathUtils.damp(
      currentTarget.current.z,
      lookTarget.z,
      cameraSmoothing,
      delta
    );

    camera.lookAt(currentTarget.current);
  });

  return null;
}
