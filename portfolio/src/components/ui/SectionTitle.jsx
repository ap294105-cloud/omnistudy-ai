import { motion } from 'motion/react';

export default function SectionTitle({ title, subtitle, align = 'left' }) {
  return (
    <div className={`section-title section-title--${align}`}>
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
        viewport={{ once: true, margin: '-100px' }}
        className="section-title__subtitle"
      >
        {subtitle}
      </motion.p>
      <motion.h2
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.1, ease: [0.25, 1, 0.5, 1] }}
        viewport={{ once: true, margin: '-100px' }}
        className="section-title__heading"
      >
        {title}
      </motion.h2>
      <motion.div
        initial={{ width: 0 }}
        whileInView={{ width: '60px' }}
        transition={{ duration: 1, delay: 0.3, ease: [0.25, 1, 0.5, 1] }}
        viewport={{ once: true, margin: '-100px' }}
        className="section-title__line"
      />
    </div>
  );
}
