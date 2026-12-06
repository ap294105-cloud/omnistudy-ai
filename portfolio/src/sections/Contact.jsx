import { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import SectionTitle from '../components/ui/SectionTitle';
import { siteConfig } from '../config/site';

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const submitTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current) {
        clearTimeout(submitTimerRef.current);
      }
    };
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Placeholder — hook up to EmailJS, Formspree, or your backend
    setSubmitted(true);
    setFormData({ name: '', email: '', message: '' });
    if (submitTimerRef.current) {
      clearTimeout(submitTimerRef.current);
    }
    submitTimerRef.current = setTimeout(() => {
      submitTimerRef.current = null;
      setSubmitted(false);
    }, 3000);
  };

  return (
    <section id="contact" className="contact">
      <div className="contact__container">
        <SectionTitle title="Get In Touch" subtitle="Let's Connect" />

        <div className="contact__grid">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
            viewport={{ once: true, margin: '-100px' }}
            className="contact__info"
          >
            <h3 className="contact__info-title">
              Let's build something great together.
            </h3>
            <p className="contact__info-text">
              I'm always open to new opportunities, collaborations, and
              interesting projects. Feel free to reach out!
            </p>
            <div className="contact__socials">
              <a
                href={siteConfig.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                className="contact__social-link"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="contact__social-icon"
                >
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
                GitHub
              </a>
              <a
                href={siteConfig.socials.gmail}
                className="contact__social-link"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="contact__social-icon"
                >
                  <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                </svg>
                Email
              </a>
            </div>
          </motion.div>

          <motion.form
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.25, 1, 0.5, 1] }}
            viewport={{ once: true, margin: '-100px' }}
            onSubmit={handleSubmit}
            className="contact__form"
          >
            <div className="contact__field">
              <input
                type="text"
                name="name"
                placeholder="Your Name"
                value={formData.name}
                onChange={handleChange}
                required
                className="contact__input"
              />
            </div>
            <div className="contact__field">
              <input
                type="email"
                name="email"
                placeholder="Your Email"
                value={formData.email}
                onChange={handleChange}
                required
                className="contact__input"
              />
            </div>
            <div className="contact__field">
              <textarea
                name="message"
                placeholder="Your Message"
                value={formData.message}
                onChange={handleChange}
                required
                rows={5}
                className="contact__input contact__textarea"
              />
            </div>
            <button
              type="submit"
              className="contact__submit"
              disabled={submitted}
            >
              {submitted ? '✓ Message Sent!' : 'Send Message'}
            </button>
          </motion.form>
        </div>

        {/* Footer */}
        <motion.footer
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
          viewport={{ once: true }}
          className="footer"
        >
          <p className="footer__text">
            Designed & Built by{' '}
            <span className="footer__accent">{siteConfig.name}</span>
          </p>
          <p className="footer__copyright">
            © {new Date().getFullYear()} All rights reserved.
          </p>
        </motion.footer>
      </div>
    </section>
  );
}
