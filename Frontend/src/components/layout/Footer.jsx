import React from 'react';

// Static assets in Next.js are served from /public.
// Keeping the URL literal avoids bundler-specific image imports.
const logoUrl = '/images/Pixelated.png';

export default function Footer({ full = true }) {
  return (
    <footer className="footer">
      <div className="footer-title">
        <img src={logoUrl} alt="ShadowMap Logo" className="logo-icon" />
        ShadowMap
      </div>
      {full && (
        <div className="footer-links">
          <button type="button">Privacy Policy</button>
          <button type="button">Terms of Service</button>
          <button type="button">Contact</button>
        </div>
      )}
      <div className="footer-info">
        <span>&copy; 2026 ShadowMap. All Rights Reserved.</span>
        <span>Developers: Aden, Faraz & Rafay</span>
      </div>
    </footer>
  );
}
