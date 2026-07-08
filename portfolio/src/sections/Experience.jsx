import { motion } from 'motion/react';
import SectionTitle from '../components/ui/SectionTitle';
import { siteConfig } from '../config/site';

export default function Experience() {
  return (
    <section id="experience" className="experience">
      <div className="experience__container">
        <SectionTitle title="Experience" subtitle="My Journey" />

        <div className="experience__timeline">
          {/* Animated vertical line */}
          <motion.div
            className="experience__line"
            initial={{ height: 0 }}
            whileInView={{ height: '100%' }}
            transition={{ duration: 2, ease: [0.25, 1, 0.5, 1] }}
            viewport={{ once: true, margin: '-100px' }}
          />

          {siteConfig.experience.map((exp, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: i % 2 === 0 ? -50 : 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 1, delay: i * 0.2, ease: [0.25, 1, 0.5, 1] }}
              viewport={{ once: true, margin: '-50px' }}
              className={`experience__item experience__item--${
                i % 2 === 0 ? 'left' : 'right'
              }`}
            >
              <div className="experience__dot" />
              <div className="experience__card">
                <span className="experience__period">{exp.period}</span>
                <h3 className="experience__role">{exp.role}</h3>
                <p className="experience__company">{exp.company}</p>
                <ul className="experience__highlights">
                  {exp.highlights.map((h, j) => (
                    <li key={j}>{h}</li>
                  ))}
                </ul>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
