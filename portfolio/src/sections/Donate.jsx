import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import SectionTitle from '../components/ui/SectionTitle';
import { siteConfig } from '../config/site';

export default function Donate() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [qrError, setQrError] = useState(false);

  useEffect(() => {
    if (!isModalOpen) return;
    setQrError(false);
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  // You can change 'yourname@upi' to your actual UPI ID. 
  // The API will automatically generate a working QR code for it!
  const upiId = 'adityapandeyop@fam'; 
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${upiId}&pn=${encodeURIComponent(siteConfig.name)}&cu=INR`;

  return (
    <section id="donate" className="donate">
      <div className="donate__container">
        <SectionTitle title="Support My Work" subtitle="Donate" align="center" />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 30 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
          viewport={{ once: true, margin: '-100px' }}
          className="donate__card"
        >
          <div className="donate__content">
            <h3 className="donate__title">Support via UPI ⚡</h3>
            <p className="donate__text">
              If you found my work helpful, interesting, or just want to support my journey in tech, 
              consider making a contribution. Your support helps me keep building open-source projects 
              and creating cool stuff on the web!
            </p>
            
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="donate__button"
            >
              <svg 
                viewBox="0 0 24 24" 
                fill="currentColor" 
                className="donate__icon"
              >
                <path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm13-2h3v2h-3v-2zm-3 0h2v2h-2v-2zm3 3h3v2h-3v-2zm-3 0h2v2h-2v-2zm3 3h3v2h-3v-2zm-3 0h2v2h-2v-2zm-3-6h2v2h-2v-2zm0 3h2v2h-2v-2zm0 3h2v2h-2v-2z"/>
              </svg>
              Show QR Code
            </button>
          </div>
        </motion.div>
      </div>

      {/* QR Code Modal Popup */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div 
            className="donate__modal-overlay"
            initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            animate={{ opacity: 1, backdropFilter: 'blur(10px)' }}
            exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            onClick={() => setIsModalOpen(false)}
          >
            <motion.div 
              className="donate__modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="donate-modal-title"
              initial={{ scale: 0.8, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 20 }}
              transition={{ type: "spring", bounce: 0.35 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button 
                type="button"
                className="donate__modal-close" 
                aria-label="Close payment modal"
                onClick={() => setIsModalOpen(false)}
              >
                ✕
              </button>
              
              <h4 id="donate-modal-title" className="donate__modal-title">Scan to Pay</h4>
              <p className="donate__modal-subtitle">Paytm, PhonePe, Google Pay, or any UPI App</p>
              
              <motion.div 
                className="donate__qr-wrapper"
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                whileHover={{ scale: 1.05, rotate: [0, -2, 2, 0] }}
              >
                <div className="donate__qr-scanner" />
                {qrError ? (
                  <div className="donate__qr-fallback" style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.9rem' }}>
                    <p style={{ marginBottom: '0.5rem', opacity: 0.8 }}>QR image unavailable offline</p>
                    <code style={{ fontWeight: 700, wordBreak: 'break-all' }}>{upiId}</code>
                  </div>
                ) : (
                  <img
                    src={qrUrl}
                    alt="UPI QR Code"
                    className="donate__qr-image"
                    onError={() => setQrError(true)}
                  />
                )}
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
