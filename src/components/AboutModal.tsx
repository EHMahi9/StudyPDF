import React, { useEffect } from 'react';
import BrandMark from './BrandMark';
import { CloseIcon, ExternalLinkIcon, FileTextIcon, LockIcon, PaletteIcon } from './Icons';

interface AboutModalProps {
  onClose: () => void;
}

const CREATOR_LINKS = [
  { label: 'Portfolio', href: 'https://www.ebnulhasanmahi.me/' },
  { label: 'GitHub', href: 'https://github.com/EHMahi9' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ebnul-hasan-mahi-580b07395/' },
];

export const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card about-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-modal-title"
        aria-describedby="about-modal-description"
      >
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close about dialog"
          autoFocus
        >
          <CloseIcon size={18} />
        </button>

        <div className="about-hero">
          <BrandMark size={54} />
          <div className="about-hero-copy">
            <span className="proposed-label">PROPOSED — UNAPPROVED</span>
            <h2 id="about-modal-title" className="about-title">
              StudyPDF
            </h2>
            <p id="about-modal-description" className="about-tagline">
              A calm, local-first desk for turning raw notes into documents worth keeping.
            </p>
          </div>
        </div>

        <div className="about-body">
          <p className="about-lead">
            Capture a lecture, a reading, or an AI explanation. StudyPDF quietly cleans the copy artifacts,
            sets the typography, and prepares a print-oriented page — without sending your material to a
            server.
          </p>

          <div className="about-facts">
            <div className="about-fact">
              <FileTextIcon size={17} />
              <div>
                <strong>Academic by default</strong>
                <span>Markdown, tables, code, KaTeX, and Bengali shaping.</span>
              </div>
            </div>
            <div className="about-fact">
              <LockIcon size={17} />
              <div>
                <strong>Kept on this device</strong>
                <span>Formatting and local history run entirely in your browser.</span>
              </div>
            </div>
            <div className="about-fact">
              <PaletteIcon size={17} />
              <div>
                <strong>Paper stays paper</strong>
                <span>A pure white #FFFFFF preview in both shell themes.</span>
              </div>
            </div>
          </div>

          <div className="creator-card">
            <span className="creator-monogram" aria-hidden="true">
              EH
            </span>
            <div className="creator-copy">
              <span className="eyebrow">Developed by</span>
              <h3>Ebnul Hasan Mahi</h3>
              <p>Independent developer · Creator of StudyPDF</p>
            </div>
          </div>

          <div className="creator-links" aria-label="Creator links">
            {CREATOR_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="creator-link"
                title={
                  link.label === 'LinkedIn'
                    ? `${link.label} — provisional link, pending confirmation`
                    : link.label
                }
              >
                <span>{link.label}</span>
                <ExternalLinkIcon size={13} />
              </a>
            ))}
            <span className="provisional-note">LinkedIn provisional</span>
          </div>

          <div className="about-footnote">
            <span className="proposed-label">Brand direction · PROPOSED — UNAPPROVED</span>
            <p>
              Logomark, palette, typography, and creator links are exploratory proposals awaiting approval.
              The optional PDF colophon is off by default and only appears when explicitly enabled.
            </p>
          </div>
        </div>

        <div className="about-footer">
          <span>StudyPDF · Web preview</span>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default AboutModal;
