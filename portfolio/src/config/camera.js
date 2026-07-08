// Camera position and lookAt target keyframes for each section
// Format: { position: [x, y, z], target: [x, y, z] }
export const cameraKeyframes = {
  hero: {
    position: [0, 0, 8],
    target: [0, 0, 0],
  },
  about: {
    position: [5, 2, 6],
    target: [0, 0.5, 0],
  },
  projects: {
    position: [-4, 3, 7],
    target: [0, 0, 0],
  },
  experience: {
    position: [0, 5, 5],
    target: [0, 0, 0],
  },
  donate: {
    position: [3, -1, 5],
    target: [0, 0, 0],
  },
  contact: {
    position: [0, 0.5, 6],
    target: [0, 0, 0],
  },
};

// Transition duration factor (higher = slower camera moves)
export const cameraSmoothing = 2;
