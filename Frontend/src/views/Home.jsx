'use client';

import React from 'react';
import { navigate } from '../lib/navigation';
import PublicNav from '../components/layout/PublicNav';
import Footer from '../components/layout/Footer';
import NetworkSphere from '../components/visuals/NetworkSphere';

export default function Home({ authenticated }) {
  const metricCards = [
    ['Searches Today', '0', 'Ready'],
    ['Connected Sources', '12', 'Online'],
    ['Image Matches', '0', 'Waiting'],
  ];

  return (
    <>
      <PublicNav authenticated={authenticated} />
      <main className="cyber-page">
        <section className="cyber-hero">
          <div className="cyber-card hero-copy reveal">
            <span className="section-label">SHADOWMAP OSINT</span>
            <h1>OSINT Intel Platform</h1>
            <p>Search images and usernames, then see the results as connected accounts and visual matches.</p>
            <div className="hero-actions">
              <button className="btn-neon" onClick={() => navigate(authenticated ? '/dashboard' : '/login')} type="button">
                Start Investigation
              </button>
              <button className="btn-glass" onClick={() => navigate('/about')} type="button">
                Learn More
              </button>
            </div>
            <div className="hero-mini-list">
              <span><i className="fa-solid fa-circle-check" /> Reverse image search</span>
              <span><i className="fa-solid fa-circle-check" /> Username detection</span>
              <span><i className="fa-solid fa-circle-check" /> Social graph view</span>
            </div>
          </div>

          <div className="sphere-stage reveal" style={{ '--delay': '80ms' }}>
            <NetworkSphere />
          </div>

          <aside className="hero-side reveal" style={{ '--delay': '140ms' }}>
            <div className="cyber-card status-card">
              <h3>System Readiness</h3>
              <div className="status-line"><span>API</span><b>Online</b></div>
              <div className="status-line"><span>Modules</span><b>2 active</b></div>
              <div className="status-line"><span>Confidence</span><b>98.6%</b></div>
            </div>
            <div className="cyber-card traffic-card">
              <h3>Intel Traffic</h3>
              <div className="mini-chart" aria-hidden="true">
                <span /><span /><span /><span /><span /><span /><span /><span />
              </div>
            </div>
            <div className="metric-row">
              {metricCards.map(([label, value, status]) => (
                <div className="metric-tile" key={label}>
                  <span>{label}</span>
                  <b>{value}</b>
                  <small>{status}</small>
                </div>
              ))}
            </div>
          </aside>
        </section>

        <section className="features reveal">
          <div className="section-header" style={{ textAlign: 'center' }}>
            <span className="section-label">WORKSPACE PREVIEW</span>
            <h2 className="section-title">Upload, search, then connect the dots.</h2>
          </div>
          <div className="features-grid">
            <button className="feature-card" onClick={() => navigate('/image-intelligence')} type="button" style={{ textAlign: 'left', cursor: 'pointer' }}>
              <h3 className="card-title"><i className="fa-solid fa-cloud-arrow-up" style={{ color: '#fff', marginRight: '10px' }} /> Image Intelligence</h3>
              <p className="card-description">Reverse image search using multiple databases.</p>
            </button>
            <button className="feature-card" onClick={() => navigate('/username-recon')} type="button" style={{ textAlign: 'left', cursor: 'pointer' }}>
              <h3 className="card-title"><i className="fa-solid fa-user-magnifying-glass" style={{ color: '#fff', marginRight: '10px' }} /> Username Search</h3>
              <p className="card-description">Scan targets across multiple platforms dynamically.</p>
            </button>
            <button className="feature-card" onClick={() => navigate('/dashboard')} type="button" style={{ textAlign: 'left', cursor: 'pointer' }}>
              <h3 className="card-title"><i className="fa-solid fa-share-nodes" style={{ color: '#fff', marginRight: '10px' }} /> Graph Results</h3>
              <p className="card-description">Visualize data using our connected graph interface.</p>
            </button>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
