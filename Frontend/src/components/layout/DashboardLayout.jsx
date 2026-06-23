'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { navigate } from '../../lib/navigation';
import { API_BASE_URL } from '../../lib/api';

const logoUrl = '/images/Pixelated.png';
const avatarUrl = '/images/default-picture.png';

const APIs = [
  {
    icon: 'fa-brands fa-google',
    gradient: 'linear-gradient(135deg,#4285F4,#34A853)',
    name: 'Google Apps Script',
    desc: 'OTP email delivery for signup & password reset',
    tag: 'Email Service',
    status: 'active',
  },
  {
    icon: 'fa-solid fa-database',
    gradient: 'linear-gradient(135deg,#722F37,#8B0000)',
    name: 'IntelBase API',
    desc: 'Email intelligence — breach records, account exposure & social presence',
    tag: 'Email Recon',
    status: 'active',
  },
  {
    icon: 'fa-solid fa-image',
    gradient: 'linear-gradient(135deg,#cc3333,#990000)',
    name: 'Yandex Visual Search',
    desc: 'Reverse image search — object detection, similar images & source tracing',
    tag: 'Custom Logic',
    status: 'active',
  },
];


export default function DashboardLayout({ title, children, onAuthChange }) {
  const pathname = usePathname() || '/';
  const [collapsed, setCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [apisOpen, setApisOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const route = pathname.replace(/\/$/, '') || '/';
  
  // NEW: State for dynamic user data in the sidebar
  const [userData, setUserData] = useState({ name: 'Loading...', role: 'OSINT Analyst' });

  // Window size is read inside effects so the component can render safely in Next.js.
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 900);
      if (window.innerWidth > 900) {
        setMobileMenuOpen(false);
      }
    };

    setCollapsed(window.innerWidth <= 900);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // NEW: Fetch user details from database for the sidebar
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
          method: 'GET',
          credentials: 'include' 
        });
        if (response.ok) {
          const data = await response.json();
          setUserData(data);
        }
      } catch (error) {
        console.error("Sidebar fetch error:", error);
      }
    };
    fetchUser();
  }, []);

  // RESTORED: Your logout logic!
  async function logout() {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (error) {
      console.error("Logout error:", error);
    }
    localStorage.removeItem('isLoggedIn');
    if (onAuthChange) onAuthChange();
    navigate('/login');
  }

  return (
    <>
      <nav className="navbar" id="navbar">
        <div className="nav-left desktop-only">
          <button className="nav-btn" onClick={() => setApisOpen(true)}>
            <i className="fa-solid fa-plug"></i> <span>Used APIs</span>
          </button>
          <button className="nav-btn" onClick={() => navigate('/settings')}>
            <i className="fa-solid fa-gear"></i> <span>Settings</span>
          </button>
          <button className="nav-btn" onClick={() => navigate('/about')}>
            <i className="fa-solid fa-circle-info"></i> <span>About Us</span>
          </button>
        </div>

        <div className="nav-left mobile-only">
          <button className="nav-btn-icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <i className={`fa-solid ${mobileMenuOpen ? 'fa-xmark' : 'fa-bars'}`}></i>
          </button>
        </div>

        <div className="nav-brand" onClick={() => navigate('/')}>
          <img src={logoUrl} alt="ShadowMap Logo" className="nav-logo" />
          <span className="brand-name">Shadow<span className="brand-accent">Map</span></span>
        </div>

        <div className="nav-right desktop-only">
          <button className="nav-btn-outline" onClick={() => navigate('/')}>
            <i className="fa-solid fa-house"></i> <span>Homepage</span>
          </button>
          <button className="nav-btn-wine" onClick={() => navigate('/contact')}>
            <i className="fa-solid fa-envelope"></i> <span>Contact Us</span>
          </button>
        </div>

        <div className="nav-right mobile-only">
          <button className="nav-btn-icon" onClick={logout}>
            <i className="fa-solid fa-arrow-right-from-bracket"></i>
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="nav-mobile-dropdown">
            <button className="mobile-nav-link" onClick={() => { setApisOpen(true); setMobileMenuOpen(false); }}>
              <i className="fa-solid fa-plug"></i> Used APIs
            </button>
            <button className="mobile-nav-link" onClick={() => { navigate('/settings'); setMobileMenuOpen(false); }}>
              <i className="fa-solid fa-gear"></i> Settings
            </button>
            <button className="mobile-nav-link" onClick={() => { navigate('/about'); setMobileMenuOpen(false); }}>
              <i className="fa-solid fa-circle-info"></i> About Us
            </button>
            <div className="dropdown-divider"></div>
            <button className="mobile-nav-link" onClick={() => { navigate('/'); setMobileMenuOpen(false); }}>
              <i className="fa-solid fa-house"></i> Homepage
            </button>
            <button className="mobile-nav-link" onClick={() => { navigate('/contact'); setMobileMenuOpen(false); }}>
              <i className="fa-solid fa-envelope"></i> Contact Us
            </button>
          </div>
        )}
      </nav>

      <div className="dashboard-layout">
        {!collapsed && isMobile && (
          <div className="sidebar-overlay" onClick={() => setCollapsed(true)}></div>
        )}

        <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`} id="sidebar">
          <div className="sidebar-brand">
            <div className="sidebar-logo-wrap">
              <img src={logoUrl} alt="ShadowMap" className="sidebar-logo-img" />
            </div>
            <div className="sidebar-brand-text">
              <h2 className="sidebar-title">ShadowMap</h2>
              <p className="sidebar-desc">OSINT Intelligence Platform</p>
            </div>
            <button className="sidebar-header-toggle mobile-only" onClick={() => setCollapsed(!collapsed)}>
              <i className="fa-solid fa-bars"></i>
            </button>
          </div>

          <div className="sidebar-divider"></div>

          <nav className="sidebar-nav">
            <p className="sidebar-section-label">RECON TOOLS</p>
            <button onClick={() => navigate('/username-recon')} className={`sidebar-link ${route === '/username-recon' ? 'active' : ''}`}>
              <span className="sidebar-icon"><i className="fa-solid fa-user-secret"></i></span>
              <span className="sidebar-link-text">Username Recon</span>
            </button>
            <button onClick={() => navigate('/email-recon')} className={`sidebar-link ${route === '/email-recon' ? 'active' : ''}`}>
              <span className="sidebar-icon"><i className="fa-solid fa-envelope-open-text"></i></span>
              <span className="sidebar-link-text">Email Recon</span>
            </button>
            <button onClick={() => navigate('/image-intelligence')} className={`sidebar-link ${route === '/image-intelligence' ? 'active' : ''}`}>
              <span className="sidebar-icon"><i className="fa-solid fa-image"></i></span>
              <span className="sidebar-link-text">Image Recon</span>
            </button>
            <button onClick={() => navigate('/profile')} className={`sidebar-link ${route === '/profile' ? 'active' : ''}`}>
              <span className="sidebar-icon"><i className="fa-solid fa-id-card"></i></span>
              <span className="sidebar-link-text">Profile</span>
            </button>
            <p className="sidebar-section-label" style={{ marginTop: '10px' }}>RECORDS</p>
            <button 
              onClick={() => {
                navigate('/dashboard');
                // Adds a tiny delay to ensure the page loads, then smoothly scrolls down
                setTimeout(() => {
                  const section = document.getElementById('view-activity');
                  if (section) {
                    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }, 100);
              }} 
              className={`sidebar-link ${route === '/dashboard' ? 'active' : ''}`}
            >
              <span className="sidebar-icon"><i className="fa-solid fa-clock-rotate-left"></i></span>
              <span className="sidebar-link-text">View Activity</span>
            </button>
          </nav>

          <div className="sidebar-footer">
            <div className="sidebar-divider"></div>
            <div className="user-card">
              <div className="user-avatar-wrap">
                <img src={userData.profilePic || avatarUrl} alt="User" className="user-avatar" />
                <span className="user-status-dot"></span>
              </div>
              <div className="user-details">
                <h4 className="user-name">{userData.name}</h4>
                <p className="user-role">{userData.role || 'OSINT Analyst'}</p>
              </div>
            </div>
            <button className="logout-btn" onClick={logout}>
              <i className="fa-solid fa-arrow-right-from-bracket"></i>
              <span className="logout-text">Logout</span>
            </button>
          </div>
        </aside>

        <button className="sidebar-toggle desktop-only" onClick={() => setCollapsed(!collapsed)} title="Toggle Sidebar">
          <i className={`fa-solid ${collapsed ? 'fa-chevron-right' : 'fa-chevron-left'}`}></i>
        </button>

        {collapsed && (
          <button className="mobile-sidebar-launcher mobile-only" onClick={() => setCollapsed(false)}>
            <i className="fa-solid fa-bars"></i>
          </button>
        )}

        <main className={`main-content ${collapsed ? 'expanded' : ''}`}>
          <div className="page-header">
            <div>
              <h1 className="page-title">{title}</h1>
              <p className="page-subtitle">Monitor activity, map networks, and review investigation history.</p>
            </div>
            <div className="header-stats">
              <div className="stat-pill"><i className="fa-solid fa-circle-dot pulse-red"></i> Live</div>
              <div className="stat-pill"><i className="fa-solid fa-shield-halved"></i> Secure Session</div>
            </div>
          </div>
          {children}
        </main>
      </div>

      {apisOpen && (
        <div className="modal-overlay" onClick={() => setApisOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><i className="fa-solid fa-plug"></i> Integrations &amp; Services</h3>
              <button className="modal-close" onClick={() => setApisOpen(false)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <div className="modal-body">
              <div className="api-grid">
                {APIs.map((api) => (
                  <div className="api-card" key={api.name}>
                    <div className="api-icon" style={{ background: api.gradient }}>
                      <i className={api.icon}></i>
                    </div>
                    <div className="api-info">
                      <h4>{api.name}</h4>
                      <p>{api.desc}</p>
                      {api.tag && <span className="api-tag">{api.tag}</span>}
                    </div>
                    <span className={`api-status ${api.status}`}>{api.status === 'active' ? 'Active' : 'Limited'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
