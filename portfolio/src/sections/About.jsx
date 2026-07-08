import { motion } from 'motion/react';
import SectionTitle from '../components/ui/SectionTitle';
import { siteConfig } from '../config/site';

export default function About() {
  return (
    <section id="about" className="about">
      <div className="about__container">
        <SectionTitle title="About Me" subtitle="Who I Am" />

        <div className="about__grid">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, ease: [0.25, 1, 0.5, 1] }}
            viewport={{ once: true, margin: '-100px' }}
            className="about__bio"
          >
            <p className="about__text">{siteConfig.bio}</p>
            <div className="about__stats">
              <div className="about__stat">
                <span className="about__stat-number">10+</span>
                <span className="about__stat-label">Projects Built</span>
              </div>
              <div className="about__stat">
                <span className="about__stat-number">5+</span>
                <span className="about__stat-label">Technologies</span>
              </div>
              <div className="about__stat">
                <span className="about__stat-number">∞</span>
                <span className="about__stat-label">Curiosity</span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.2, ease: [0.25, 1, 0.5, 1] }}
            viewport={{ once: true, margin: '-100px' }}
            className="about__skills"
          >
            <h3 className="about__skills-title">Tech Stack</h3>
            {siteConfig.skills.map((skill, i) => (
              <motion.div
                key={skill.name}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: i * 0.08, ease: [0.25, 1, 0.5, 1] }}
                viewport={{ once: true }}
                className="about__skill"
              >
                <div className="about__skill-header">
                  <span className="about__skill-icon">{skill.icon}</span>
                  <span className="about__skill-name">{skill.name}</span>
                  <span className="about__skill-pct">{skill.proficiency}%</span>
                </div>
                <div className="about__skill-bar">
                  <motion.div
                    className="about__skill-fill"
                    initial={{ width: 0 }}
                    whileInView={{ width: `${skill.proficiency}%` }}
                    transition={{ duration: 1.5, delay: 0.3 + i * 0.08, ease: [0.25, 1, 0.5, 1] }}
                    viewport={{ once: true }}
                  />
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
