import {
  EffectComposer,
  Bloom,
  Vignette,
} from '@react-three/postprocessing';
import { sceneConfig } from '../../config/theme';

export default function Effects() {
  const { bloom } = sceneConfig;

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        intensity={bloom.intensity}
        luminanceThreshold={bloom.luminanceThreshold}
        luminanceSmoothing={bloom.luminanceSmoothing}
        mipmapBlur={bloom.mipmapBlur}
      />
      <Vignette offset={0.3} darkness={0.7} />
    </EffectComposer>
  );
}
