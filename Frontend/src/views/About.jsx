'use client';

import React from 'react';
import PublicNav from '../components/layout/PublicNav';
import Footer from '../components/layout/Footer';

export default function About({ authenticated }) {
  return (
    <>
      <PublicNav authenticated={authenticated} />
      <div className="about-page-wrapper">
        <div className="about-background" />
        <div className="about-overlay" />
        <div className="about-content-container">
          <h1 className="about-main-title">About ShadowMap</h1>
          <p className="about-description">
            ShadowMap is a cutting-edge OSINT tool developed to streamline digital footprint tracking.
            By correlating usernames, analyzing images, and investigating emails, we empower analysts to uncover digital networks rapidly and accurately.
          </p>
          <div className="about-stats-grid">
            <div className="about-stat-card">
              <div className="stat-value">5M+</div>
              <div className="stat-label">Searches</div>
            </div>
            <div className="about-stat-card">
              <div className="stat-value">12</div>
              <div className="stat-label">Modules</div>
            </div>
            <div className="about-stat-card">
              <div className="stat-value">99%</div>
              <div className="stat-label">Uptime</div>
            </div>
            <div className="about-stat-card">
              <div className="stat-value">24/7</div>
              <div className="stat-label">Support</div>
            </div>
          </div>
        </div>
        <div className="about-footer-wrapper">
          <Footer />
        </div>
      </div>
    </>
  );
}
