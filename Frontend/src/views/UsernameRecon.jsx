'use client';

import React, { useState } from 'react';
import { navigate } from '../lib/navigation';
import DashboardLayout from '../components/layout/DashboardLayout';
import { API_BASE_URL } from '../lib/api';

const getPlatformIcon = (platformName) => {
  const icons = {
    'github': 'fa-brands fa-github',
    'x (twitter)': 'fa-brands fa-x-twitter',
    'twitter / x': 'fa-brands fa-x-twitter',
    'reddit': 'fa-brands fa-reddit-alien',
    'pinterest': 'fa-brands fa-pinterest',
    'chess.com': 'fa-solid fa-chess-knight',
    'instagram': 'fa-brands fa-instagram'
  };
  return icons[platformName.toLowerCase()] || 'fa-solid fa-globe';
};

export default function UsernameRecon(props) {
  const [username, setUsername] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  const handleSearch = async () => {
    if (!username.trim()) return;
    setIsSearching(true);
    setError(null);
    setResults([]);
    setStats(null);

    const startTime = performance.now();

    try {
      const response = await fetch(`${API_BASE_URL}/api/recon/username`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // <--- CRUCIAL FIX: Sends auth cookie to backend
        body: JSON.stringify({ username })
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to scan username');
      }

      const endTime = performance.now();
      const fetchedResults = data.results || [];
      setResults(fetchedResults);

      setStats({
        found: fetchedResults.filter(r => r.exists).length,
        total: fetchedResults.length || 6,
        time: Math.round(endTime - startTime)
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <DashboardLayout title="USERNAME RECONNAISSANCE" {...props}>
      <div className="clean-tool-page reveal" style={{ padding: '0px' }}>
        <button onClick={() => navigate('/dashboard')} className="btn-back">
          <i className="fa-solid fa-arrow-left"></i> Back to Dashboard
        </button>

        <div className="search-container-card">
          <p style={{ color: '#888', marginBottom: '20px', fontSize: '1.1rem' }}>Scan the target across multiple platforms dynamically.</p>
          <div className="username-search-row">
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter target username..."
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              disabled={isSearching}
            />
            <button className="btn-wine-search" onClick={handleSearch} disabled={isSearching} type="button">
              {isSearching ? 'Scanning...' : 'Scan Target'}
            </button>
          </div>
        </div>

        {error && <div style={{ color: '#ff4d4d', textAlign: 'center', marginBottom: '2rem' }}>{error}</div>}

        {stats && (
          <div className="scan-results-container">
            <div className="scan-stats-bar">
              <div className="stat-item"><i className="fa-solid fa-user"></i> <span style={{ color: '#fff' }}>{username}</span></div>
              <div className="stat-item"><i className="fa-solid fa-circle-check" style={{ color: '#22c55e' }}></i><span>Found on <b style={{ color: '#fff' }}>{stats.found}</b> / {stats.total} platforms</span></div>
              <div className="stat-item"><i className="fa-solid fa-clock"></i> <span>Completed in <b style={{ color: '#fff' }}>{stats.time}ms</b></span></div>
            </div>

            <div className="results-card-grid">
              {results.map((res, index) => (
                <div className={`recon-card ${res.exists ? 'card-found' : 'card-missing'}`} key={index}>
                  <div className="recon-card-header">
                    <div className="platform-name">
                      <i className={getPlatformIcon(res.platform)} />
                      <span>{res.platform}</span>
                    </div>
                    <span className={`status-badge ${res.exists ? 'badge-found' : 'badge-missing'}`}>
                      {res.exists ? 'FOUND' : 'NOT FOUND'}
                    </span>
                  </div>
                  <div className="recon-card-body">
                    {res.exists ? (
                      <>
                        <div className="info-row"><span className="info-label">Name</span><span className="info-value">{res.name || username}</span></div>
                        {res.url && (
                          <div className="info-row" style={{ marginTop: '5px' }}>
                            <a href={res.url} target="_blank" rel="noopener noreferrer" className="btn-view-profile" style={{ width: '100%', display: 'block' }}>
                              View Profile <i className="fa-solid fa-arrow-up-right-from-square"></i>
                            </a>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="info-row note-row">
                        <span className="info-label">Note</span>
                        <span className="info-value missing-note">{res.note || 'No profile data found.'}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
