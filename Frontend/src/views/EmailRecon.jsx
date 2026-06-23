'use client';

import React, { useState } from 'react';
import { navigate } from '../lib/navigation';
import DashboardLayout from '../components/layout/DashboardLayout';
import { API_BASE_URL } from '../lib/api';

// ─── Icon Helpers ─────────────────────────────────────────────────────────────

function getPlatformIcon(name) {
  const n = (name || '').toLowerCase();
  if (n.includes('instagram')) return 'fa-brands fa-instagram';
  if (n.includes('google')) return 'fa-brands fa-google';
  if (n.includes('facebook')) return 'fa-brands fa-facebook';
  if (n.includes('twitter') || n === 'x') return 'fa-brands fa-x-twitter';
  if (n.includes('github')) return 'fa-brands fa-github';
  if (n.includes('steam')) return 'fa-brands fa-steam';
  if (n.includes('discord')) return 'fa-brands fa-discord';
  if (n.includes('reddit')) return 'fa-brands fa-reddit-alien';
  if (n.includes('tiktok')) return 'fa-brands fa-tiktok';
  if (n.includes('microsoft') || n.includes('outlook') || n.includes('live')) return 'fa-brands fa-microsoft';
  if (n.includes('spotify')) return 'fa-brands fa-spotify';
  if (n.includes('linkedin')) return 'fa-brands fa-linkedin';
  if (n.includes('youtube')) return 'fa-brands fa-youtube';
  if (n.includes('apple')) return 'fa-brands fa-apple';
  if (n.includes('amazon')) return 'fa-brands fa-amazon';
  if (n.includes('adobe')) return 'fa-brands fa-adobe';
  if (n.includes('dropbox')) return 'fa-brands fa-dropbox';
  if (n.includes('paypal')) return 'fa-brands fa-paypal';
  if (n.includes('pinterest')) return 'fa-brands fa-pinterest';
  if (n.includes('snapchat')) return 'fa-brands fa-snapchat';
  if (n.includes('twitch')) return 'fa-brands fa-twitch';
  if (n.includes('wordpress')) return 'fa-brands fa-wordpress';
  if (n.includes('gitlab')) return 'fa-brands fa-gitlab';
  if (n.includes('bitbucket')) return 'fa-brands fa-bitbucket';
  if (n.includes('gravatar')) return 'fa-solid fa-id-badge';
  if (n.includes('tumblr')) return 'fa-brands fa-tumblr';
  if (n.includes('deviant')) return 'fa-brands fa-deviantart';
  if (n.includes('chess')) return 'fa-solid fa-chess-knight';
  if (n.includes('mozilla') || n.includes('firefox')) return 'fa-brands fa-firefox-browser';
  if (n.includes('notion')) return 'fa-solid fa-n';
  if (n.includes('proton')) return 'fa-solid fa-shield-halved';
  if (n.includes('peloton')) return 'fa-solid fa-person-biking';
  if (n.includes('trello')) return 'fa-brands fa-trello';
  if (n.includes('airbnb')) return 'fa-brands fa-airbnb';
  if (n.includes('sirius')) return 'fa-solid fa-radio';
  if (n.includes('untappd')) return 'fa-solid fa-beer-mug-empty';
  return 'fa-solid fa-globe';
}

function getOriginIcon(origin) {
  if (!origin) return 'fa-solid fa-globe';
  const lower = origin.toLowerCase();
  if (lower.includes('instagram')) return 'fa-brands fa-instagram';
  if (lower.includes('google')) return 'fa-brands fa-google';
  if (lower.includes('facebook')) return 'fa-brands fa-facebook';
  if (lower.includes('twitter') || lower.includes('x.com')) return 'fa-brands fa-x-twitter';
  if (lower.includes('github')) return 'fa-brands fa-github';
  if (lower.includes('steam')) return 'fa-brands fa-steam';
  if (lower.includes('discord')) return 'fa-brands fa-discord';
  if (lower.includes('reddit')) return 'fa-brands fa-reddit-alien';
  if (lower.includes('tiktok')) return 'fa-brands fa-tiktok';
  if (lower.includes('microsoft') || lower.includes('live.com') || lower.includes('outlook')) return 'fa-brands fa-microsoft';
  if (lower.includes('spotify')) return 'fa-brands fa-spotify';
  if (lower.includes('amazon')) return 'fa-brands fa-amazon';
  if (lower.includes('apple')) return 'fa-brands fa-apple';
  return 'fa-solid fa-globe';
}

function fmtDate(dateStr) {
  if (!dateStr) return '—';
  if (dateStr.includes('T')) {
    return dateStr.split('T')[0].slice(0, 7); // YYYY-MM
  }
  return dateStr;
}

function trimOrigin(origin) {
  if (!origin) return '—';
  const atIdx = origin.indexOf('@');
  const clean = atIdx !== -1 ? origin.slice(atIdx + 1) : origin;
  return clean.length > 65 ? clean.substring(0, 65) + '…' : clean;
}

function isObjectArray(arr) {
  return Array.isArray(arr) && arr.length > 0 && typeof arr[0] === 'object' && arr[0] !== null;
}

function NestedObjectBlock({ obj }) {
  if (!obj || typeof obj !== 'object') return <span className="er-field-val">{String(obj)}</span>;
  const entries = Object.entries(obj).filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== false);
  if (entries.length === 0) return null;
  return (
    <div className="er-nested-block">
      {entries.map(([k, v]) => {
        const label = k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        let display;
        if (typeof v === 'boolean') display = v ? 'Yes' : 'No';
        else if (Array.isArray(v)) display = isObjectArray(v) ? `(${v.length} items)` : v.join(', ');
        else if (typeof v === 'object') display = JSON.stringify(v);
        else display = String(v);
        const shortened = display.length > 70 ? display.substring(0, 70) + '…' : display;
        return (
          <div className="er-nested-row" key={k}>
            <span className="er-nested-key">{label}</span>
            <span className="er-nested-val" title={display}>{shortened}</span>
          </div>
        );
      })}
    </div>
  );
}

function AccountDataFields({ data }) {
  if (!data || typeof data !== 'object') return null;

  const fieldIcons = {
    username: 'fa-solid fa-at',
    full_name: 'fa-solid fa-user',
    name: 'fa-solid fa-user',
    email: 'fa-solid fa-envelope',
    status: 'fa-solid fa-circle-dot',
    account_type: 'fa-solid fa-id-card',
    avatar_url: 'fa-solid fa-image',
    profile_url: 'fa-solid fa-link',
    id: 'fa-solid fa-fingerprint',
    date_joined: 'fa-solid fa-calendar',
    is_private: 'fa-solid fa-lock',
    is_moderator: 'fa-solid fa-star',
    linked_accounts: 'fa-solid fa-link',
    phone_numbers: 'fa-solid fa-phone',
    vehicles: 'fa-solid fa-car',
    plans: 'fa-solid fa-list',
    authentication_methods: 'fa-solid fa-key',
    masked_email: 'fa-solid fa-envelope',
    masked_username: 'fa-solid fa-at',
    education: 'fa-solid fa-graduation-cap',
    experience: 'fa-solid fa-briefcase',
    positions: 'fa-solid fa-briefcase',
    skills: 'fa-solid fa-wrench',
    languages: 'fa-solid fa-language',
    certifications: 'fa-solid fa-certificate',
    location: 'fa-solid fa-location-dot',
    connections: 'fa-solid fa-people-group',
    followers: 'fa-solid fa-users',
    following: 'fa-solid fa-user-plus',
  };

  return (
    <div className="er-acct-fields">
      {Object.entries(data).map(([key, val]) => {
        if (val === null || val === undefined || val === '' || val === false) return null;

        const icon = fieldIcons[key] || 'fa-solid fa-circle-dot';
        const label = key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

        if (typeof val === 'boolean') {
          return (
            <div className="er-field-row" key={key}>
              <span className="er-field-key"><i className={icon}></i> {label}</span>
              <span className="er-field-val">{val ? 'Yes' : 'No'}</span>
            </div>
          );
        }

        if (key === 'avatar_url' && typeof val === 'string' && val.startsWith('http')) {
          return (
            <div className="er-field-row" key={key}>
              <span className="er-field-key"><i className="fa-solid fa-image"></i> Avatar</span>
              <img src={val} alt="avatar" className="er-acct-avatar" onError={e => { e.target.style.display = 'none'; }} />
            </div>
          );
        }

        if (key === 'profile_url' && typeof val === 'string' && val.startsWith('http')) {
          return (
            <div className="er-field-row" key={key}>
              <span className="er-field-key"><i className="fa-solid fa-link"></i> Profile</span>
              <a href={val} target="_blank" rel="noopener noreferrer" className="er-acct-link">
                {val.length > 45 ? val.substring(0, 45) + '…' : val}
              </a>
            </div>
          );
        }

        if (isObjectArray(val)) {
          return (
            <div className="er-nested-section" key={key}>
              <div className="er-nested-section-title">
                <i className={icon}></i> {label}
                <span className="er-nested-count">{val.length}</span>
              </div>
              <div className="er-nested-section-body">
                {val.map((item, idx) => <NestedObjectBlock key={idx} obj={item} />)}
              </div>
            </div>
          );
        }

        if (Array.isArray(val)) {
          const joined = val.join(', ');
          return (
            <div className="er-field-row" key={key}>
              <span className="er-field-key"><i className={icon}></i> {label}</span>
              <span className="er-field-val" title={joined}>
                {joined.length > 60 ? joined.substring(0, 60) + '…' : joined}
              </span>
            </div>
          );
        }

        if (typeof val === 'object') {
          return (
            <div className="er-nested-section" key={key}>
              <div className="er-nested-section-title">
                <i className={icon}></i> {label}
              </div>
              <div className="er-nested-section-body">
                <NestedObjectBlock obj={val} />
              </div>
            </div>
          );
        }

        const strVal = String(val);
        return (
          <div className="er-field-row" key={key}>
            <span className="er-field-key"><i className={icon}></i> {label}</span>
            <span className="er-field-val" title={strVal}>
              {strVal.length > 60 ? strVal.substring(0, 60) + '…' : strVal}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function SummaryCard({ icon, label, value, accent }) {
  return (
    <div className="er-summary-card">
      <div className="er-summary-icon" style={{ color: accent || '#722F37' }}>
        <i className={icon}></i>
      </div>
      <div className="er-summary-info">
        <span className="er-summary-label">{label}</span>
        <span className="er-summary-value">{value}</span>
      </div>
    </div>
  );
}

function AccountCard({ account }) {
  const { data, module } = account;
  return (
    <div className="er-acct-card">
      <div className="er-acct-header">
        <div className="er-acct-platform">
          <i className={getPlatformIcon(module?.name)}></i>
          <span>{module?.name_formatted || module?.name || 'Unknown'}</span>
        </div>
        {module?.domain && (
          <span className="er-acct-domain">{module.domain}</span>
        )}
      </div>
      <AccountDataFields data={data} />
    </div>
  );
}

function DataBreachCard({ breach }) {
  return (
    <div className="er-breach-card">
      <div className="er-breach-header">
        <div className="er-breach-source">
          <i className="fa-solid fa-database"></i>
          <span>{breach.source?.name || 'Unknown Source'}</span>
        </div>
        <div className="er-breach-date">
          <i className="fa-regular fa-calendar"></i>
          <span>{fmtDate(breach.source?.date)}</span>
        </div>
      </div>
      <div className="er-breach-body">
        {breach.email && <div className="er-field-row"><span className="er-field-key"><i className="fa-solid fa-envelope"></i> Email</span><span className="er-field-val">{breach.email}</span></div>}
        {breach.username && <div className="er-field-row"><span className="er-field-key"><i className="fa-solid fa-at"></i> Username</span><span className="er-field-val">{breach.username}</span></div>}
        {breach.full_name && <div className="er-field-row"><span className="er-field-key"><i className="fa-solid fa-user"></i> Full Name</span><span className="er-field-val">{breach.full_name}</span></div>}
        {breach.password && <div className="er-field-row"><span className="er-field-key"><i className="fa-solid fa-lock"></i> Password</span><span className="er-field-val er-redacted">{breach.password}</span></div>}
        {breach.hash && <div className="er-field-row"><span className="er-field-key"><i className="fa-solid fa-hashtag"></i> Hash</span><span className="er-field-val er-mono">{breach.hash.length > 50 ? breach.hash.substring(0, 50) + '…' : breach.hash}</span></div>}
        {breach.ip_address && <div className="er-field-row"><span className="er-field-key"><i className="fa-solid fa-network-wired"></i> IP</span><span className="er-field-val">{breach.ip_address}</span></div>}
        {breach.phone_number && <div className="er-field-row"><span className="er-field-key"><i className="fa-solid fa-phone"></i> Phone</span><span className="er-field-val">{breach.phone_number}</span></div>}
      </div>
    </div>
  );
}

function StealerLogCard({ log, index }) {
  return (
    <div className="er-stealer-card">
      <div className="er-stealer-index">#{index + 1}</div>
      <div className="er-stealer-body">
        <div className="er-field-row">
          <span className="er-field-key"><i className={getOriginIcon(log.origin)}></i> Origin</span>
          <span className="er-field-val er-origin" title={log.origin}>{trimOrigin(log.origin)}</span>
        </div>
        <div className="er-field-row">
          <span className="er-field-key"><i className="fa-solid fa-user"></i> Login</span>
          <span className="er-field-val er-redacted">{log.login || '—'}</span>
        </div>
        <div className="er-field-row">
          <span className="er-field-key"><i className="fa-solid fa-key"></i> Password</span>
          <span className="er-field-val er-redacted">{log.password || '—'}</span>
        </div>
      </div>
    </div>
  );
}

function TimelineCard({ entry }) {
  return (
    <div className="er-timeline-entry">
      <div className="er-timeline-dot"></div>
      <div className="er-timeline-content">
        <span className="er-timeline-name">{entry.name}</span>
        <span className="er-timeline-src er-badge-src">{entry.source?.replace('_', ' ')}</span>
        <span className="er-timeline-date">{fmtDate(entry.date)}</span>
      </div>
    </div>
  );
}

export default function EmailRecon(props) {
  const [email, setEmail] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('accounts');

  const handleSearch = async () => {
    if (!email.trim()) return;
    setIsSearching(true);
    setError(null);
    setResult(null);
    setActiveTab('accounts');

    try {
      const response = await fetch(`${API_BASE_URL}/api/recon/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // <--- CRUCIAL FIX: Sends auth cookie to backend
        body: JSON.stringify({ email: email.trim() })
      });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.message || 'Lookup failed.');
      setResult(json.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSearching(false);
    }
  };

  const meta = result?.meta || {};
  const validator = result?.validator || {};
  const accounts = result?.identifier?.accounts || [];
  const breaches = result?.data_breaches?.results || [];
  const breachCount = result?.data_breaches?.amount ?? breaches.length;
  const breachSrcs = result?.data_breaches?.sources ?? 0;
  const stealerLogs = result?.stealer_logs?.results || [];
  const stealerCount = result?.stealer_logs?.count ?? stealerLogs.length;
  const timeline = meta?.timeline || [];

  const TABS = [
    { id: 'accounts', label: 'Accounts', icon: 'fa-solid fa-globe', count: accounts.length, accent: '#9b6dff' },
    { id: 'breaches', label: 'Data Breaches', icon: 'fa-solid fa-database', count: breachCount, accent: '#ef4444' },
    { id: 'stealer', label: 'Stealer Logs', icon: 'fa-solid fa-spider', count: stealerCount, accent: '#f97316' },
    { id: 'timeline', label: 'Timeline', icon: 'fa-solid fa-clock', count: timeline.length, accent: '#22c55e' },
  ];

  return (
    <DashboardLayout title="EMAIL RECONNAISSANCE" {...props}>
      <div className="clean-tool-page reveal" style={{ padding: '0px' }}>
        <button onClick={() => navigate('/dashboard')} className="btn-back">
          <i className="fa-solid fa-arrow-left"></i> Back to Dashboard
        </button>

        <div className="search-container-card">
          <i className="fa-solid fa-envelope-open-text" style={{ fontSize: '3.5rem', color: '#722F37', marginBottom: '16px' }}></i>
          <h2 style={{ color: '#fff', marginBottom: '8px' }}>Email Reconnaissance</h2>
          <p style={{ color: '#888', marginBottom: '28px' }}>
            Deep-dive an email address — accounts, data breaches, stealer logs and more.
          </p>
          <div className="username-search-row">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter target email address..."
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              disabled={isSearching}
            />
            <button className="btn-wine-search" onClick={handleSearch} disabled={isSearching} type="button">
              {isSearching
                ? <><i className="fa-solid fa-spinner fa-spin"></i>&nbsp;Scanning…</>
                : <><i className="fa-solid fa-magnifying-glass"></i>&nbsp;Scan Target</>}
            </button>
          </div>
        </div>

        {isSearching && (
          <div className="er-loading-bar">
            <div className="er-loading-pulse"></div>
            <span>Querying intelligence databases…</span>
          </div>
        )}

        {error && (
          <div className="er-error-box">
            <i className="fa-solid fa-triangle-exclamation"></i>
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="er-results-wrapper">

            <div className="er-meta-strip">
              <div className="er-meta-left">
                <div className="er-meta-email">
                  <i className="fa-solid fa-envelope-circle-check"></i>
                  <span>{meta.email || email}</span>
                  {meta.cloaked && <span className="er-badge-cloaked"><i className="fa-solid fa-mask"></i> Cloaked</span>}
                </div>
                {(meta.first_seen || meta.last_seen) && (
                  <div className="er-meta-dates">
                    {meta.first_seen && <span><i className="fa-solid fa-hourglass-start"></i> First seen: {fmtDate(meta.first_seen)}</span>}
                    {meta.last_seen && <span><i className="fa-solid fa-hourglass-end"></i> Last seen: {fmtDate(meta.last_seen)}</span>}
                  </div>
                )}
              </div>
              <div className="er-meta-right">
                {validator && Object.keys(validator).length > 0 && (
                  <div className="er-validator-pills">
                    {Object.entries(validator).map(([k, v]) => (
                      v !== null && v !== undefined && (
                        <span key={k} className={`er-validator-pill ${v === true ? 'pill-green' : v === false ? 'pill-red' : ''}`}>
                          <i className={v === true ? 'fa-solid fa-check' : v === false ? 'fa-solid fa-xmark' : 'fa-solid fa-circle-dot'}></i>
                          {k.replace(/_/g, ' ')}
                        </span>
                      )
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="er-summary-strip">
              <SummaryCard icon="fa-solid fa-globe" label="Accounts Found" value={accounts.length} accent="#9b6dff" />
              <SummaryCard icon="fa-solid fa-database" label="Data Breaches" value={breachCount} accent="#ef4444" />
              <SummaryCard icon="fa-solid fa-spider" label="Stealer Logs" value={stealerCount} accent="#f97316" />
              <SummaryCard icon="fa-solid fa-layer-group" label="Breach Sources" value={breachSrcs} accent="#22c55e" />
              <SummaryCard icon="fa-solid fa-clock" label="Timeline Events" value={timeline.length} accent="#38bdf8" />
            </div>

            <div className="er-tabs">
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  className={`er-tab ${activeTab === tab.id ? 'er-tab-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <i className={tab.icon}></i>
                  {tab.label}
                  {tab.count > 0 && (
                    <span className="er-tab-count" style={{ background: tab.accent + '28', color: tab.accent, borderColor: tab.accent + '55' }}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {activeTab === 'accounts' && (
              <div className="er-tab-panel">
                {accounts.length === 0 ? (
                  <div className="er-empty-state">
                    <i className="fa-solid fa-user-slash"></i>
                    <p>No account registrations found for this email.</p>
                  </div>
                ) : (
                  <div className="er-acct-grid">
                    {accounts.map((acct, i) => <AccountCard key={i} account={acct} />)}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'breaches' && (
              <div className="er-tab-panel">
                {breaches.length === 0 ? (
                  <div className="er-empty-state">
                    <i className="fa-solid fa-shield-halved"></i>
                    <p>No data breach records found for this email.</p>
                  </div>
                ) : (
                  <>
                    <p className="er-count-note">Showing {breaches.length} of {breachCount} records across {breachSrcs} sources.</p>
                    <div className="er-breach-list">
                      {breaches.map((b, i) => <DataBreachCard key={i} breach={b} />)}
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === 'stealer' && (
              <div className="er-tab-panel">
                {result?.stealer_logs?.redacted && (
                  <div className="er-redacted-notice">
                    <i className="fa-solid fa-eye-slash"></i>
                    <span>Login/password fields are partially redacted by the API — origins are shown in full.</span>
                  </div>
                )}
                {stealerLogs.length === 0 ? (
                  <div className="er-empty-state">
                    <i className="fa-solid fa-shield-halved"></i>
                    <p>No stealer log records found for this email.</p>
                  </div>
                ) : (
                  <>
                    <p className="er-count-note">Showing {stealerLogs.length} of {stealerCount} stealer log entries.</p>
                    <div className="er-stealer-list">
                      {stealerLogs.map((log, i) => <StealerLogCard key={i} log={log} index={i} />)}
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === 'timeline' && (
              <div className="er-tab-panel">
                {timeline.length === 0 ? (
                  <div className="er-empty-state">
                    <i className="fa-solid fa-clock"></i>
                    <p>No timeline data available for this email.</p>
                  </div>
                ) : (
                  <div className="er-timeline">
                    {timeline.map((entry, i) => <TimelineCard key={i} entry={entry} />)}
                  </div>
                )}
              </div>
            )}

          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
