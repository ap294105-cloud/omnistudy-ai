import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppStore } from '../../store/useAppStore';

export default function Loader() {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);
  const setLoaded = useAppStore((s) => s.setLoaded);

  useEffect(() => {
    if (progress >= 100) return;

    // Fast simulated progress since we don't have heavy external 3D assets to load
    const interval = setInterval(() => {
      setProgress((prev) => Math.min(100, prev + Math.random() * 25 + 5));
    }, 100);

    return () => clearInterval(interval);
  }, [progress]);

  useEffect(() => {
    if (progress < 100) return;

    const timer = setTimeout(() => {
      setVisible(false);
      setLoaded();
    }, 400); // Small delay to let the UI finish animating

    return () => clearTimeout(timer);
  }, [progress, setLoaded]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          exit={{ opacity: 0, filter: 'blur(10px)' }}
          transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
          className="loader"
        >
          <div className="loader__content">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
              className="loader__icon"
            >
              <span className="loader__bracket">&lt;</span>
              <span className="loader__text">AP</span>
              <span className="loader__bracket">/&gt;</span>
            </motion.div>
            <div className="loader__bar-container">
              <motion.div
                className="loader__bar"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(progress, 100)}%` }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              />
            </div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="loader__percentage"
            >
              {Math.min(Math.round(progress), 100)}%
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
