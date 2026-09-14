import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import './CTA.css';

const CTA = ({ onApplyClick }) => {
  return (
    <section className="cta-section">
      <div className="container">
        <motion.div 
          className="cta-content"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <h2 className="cta-title">
            Your research<br />
            deserves to be celebrated
          </h2>
          <p className="cta-subtitle">
            Join India's most distinguished roster of pharmaceutical innovators.<br />
            Applications close on 12th Sep 2026
          </p>
          <button type="button" className="cta-btn" onClick={onApplyClick}>
            APPLY NOW <ArrowRight width={28} height={22} />
          </button>
        </motion.div>
      </div>
    </section>
  );
};

export default CTA;
