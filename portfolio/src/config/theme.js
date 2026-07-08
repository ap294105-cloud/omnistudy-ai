// 3D scene configuration
export const sceneConfig = {
  particles: {
    count: 2000,
    size: 0.015,
    spread: 15,
    color: '#6C63FF',
    opacity: 0.6,
  },
  bloom: {
    intensity: 1.5,
    luminanceThreshold: 0.1,
    luminanceSmoothing: 0.9,
    mipmapBlur: true,
  },
  heroModel: {
    color: '#6C63FF',
    emissiveColor: '#4a3fcf',
    emissiveIntensity: 0.4,
    metalness: 0.9,
    roughness: 0.15,
    wireframeColor: '#8b83ff',
    wireframeOpacity: 0.15,
    rotationSpeed: 0.15,
  },
  lights: {
    ambient: { intensity: 0.3, color: '#ffffff' },
    directional: { intensity: 1.5, color: '#e0d6ff', position: [5, 5, 5] },
    point: [
      { intensity: 2, color: '#6C63FF', position: [-5, 3, -3] },
      { intensity: 1.5, color: '#4a3fcf', position: [5, -2, 3] },
    ],
  },
  environment: {
    preset: 'night',
    backgroundBlurriness: 1,
    backgroundIntensity: 0.02,
  },
};

// Mobile overrides
export const mobileOverrides = {
  particles: { count: 800, size: 0.02 },
  bloom: { intensity: 0.8 },
};
