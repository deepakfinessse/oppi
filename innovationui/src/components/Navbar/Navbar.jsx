import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import oppiLogo from '../../assets/Oppi-logo.png';
import './Navbar.css';

const Navbar = ({ onApplyClick }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'ABOUT', href: '#about' },
    { name: 'WHY PARTICIPATE', href: '#categories' },
    { name: 'RULES', href: '#eligibility' },
    { name: 'JURY', href: '#jury' },
    { name: 'HELP', href: '/Help_doc.pdf', target: '_blank', rel: 'noopener noreferrer' },
  ];

  const handleApplyClick = (e) => {
    e?.preventDefault();
    setIsMobileMenuOpen(false);
    if (onApplyClick) {
      onApplyClick();
    }
  };

  return (
    <nav className={`navbar ${isScrolled ? 'scrolled' : ''}`}>
      <div className="container nav-container">
        <div className="nav-brand">
          <img src={oppiLogo} alt="OPPI Logo" className="logo-img" />
        </div>

        <ul className={`nav-links ${isMobileMenuOpen ? 'active' : ''}`}>
          {navLinks.map((link) => (
            <li key={link.name}>
              {/* Assuming these are anchor links for the homepage */}
              <a
                href={link.href.startsWith('/') || link.href.startsWith('http') ? link.href : `/${link.href}`}
                target={link.target || undefined}
                rel={link.rel || undefined}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {link.name}
              </a>
            </li>
          ))}
          <li className="mobile-only-action">
            <button type="button" className="apply-btn" onClick={handleApplyClick}>
              APPLY NOW <ArrowRight width={23} height={18} />
            </button>
          </li>
        </ul>

        <div className="nav-action">
          <button type="button" className="apply-btn" onClick={handleApplyClick}>
            APPLY NOW <ArrowRight width={23} height={18} />
          </button>
        </div>

        <div className="mobile-toggle" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <X /> : <Menu />}
        </div>
      </div>
    </nav >
  );
};

export default Navbar;
