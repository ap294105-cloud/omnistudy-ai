import { motion } from 'motion/react';
import { siteConfig } from '../config/site';

const letterVariants = {
  hidden: { opacity: 0, y: 50 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: 1.2 + i * 0.05,
      duration: 0.8,
      ease: [0.25, 1, 0.5, 1],
    },
  }),
};

export default function Hero() {
  const nameLetters = siteConfig.name.split('');

  return (
    <section id="hero" className="hero">
      <div className="hero__content">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1, ease: [0.25, 1, 0.5, 1] }}
          className="hero__greeting"
        >
          Hello, I'm
        </motion.p>

        <h1 className="hero__name">
          {nameLetters.map((letter, i) => (
            <motion.span
              key={i}
              custom={i}
              variants={letterVariants}
              initial="hidden"
              animate="visible"
              className={
                letter === ' ' ? 'hero__name-space' : 'hero__name-letter'
              }
            >
              {letter === ' ' ? '\u00A0' : letter}
            </motion.span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 2, ease: [0.25, 1, 0.5, 1] }}
          className="hero__title"
        >
          {siteConfig.title}
          <span className="hero__title-accent"> — {siteConfig.subtitle}</span>
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 2.4, ease: [0.25, 1, 0.5, 1] }}
          className="hero__cta-group"
        >
          <a href="#projects" className="hero__cta hero__cta--primary">
            View My Work
          </a>
          <a href="#contact" className="hero__cta hero__cta--secondary">
            Get In Touch
          </a>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 3, duration: 1.2, ease: [0.25, 1, 0.5, 1] }}
        className="hero__scroll-indicator"
      >
        <div className="hero__scroll-line" />
        <span className="hero__scroll-text">Scroll</span>
      </motion.div>
    </section>
  );
}
