'use client';

import React from 'react';
import { navigate } from '../../lib/navigation';

const logoUrl = '/images/Pixelated.png';

export default function PublicNav({ authenticated }) {
  return (
    <nav className="navbar">
      <div className="nav-container">
        <button className="logo logo-button" onClick={() => navigate('/')} type="button">
          <img src={logoUrl} alt="Logo" className="logo-icon" />
          <span className="logo-text"><b>ShadowMap</b></span>
        </button>

        <ul className="nav-links">
          <li><button onClick={() => navigate('/')} type="button">Home</button></li>
          <li><button onClick={() => navigate('/about')} type="button">About</button></li>
          <li><button onClick={() => navigate('/contact')} type="button">Contact</button></li>
        </ul>

        <div className="nav-button">
          {authenticated ? (
            <button className="btn btn-primary" onClick={() => navigate('/dashboard')} type="button">
              Dashboard
            </button>
          ) : (
            <>
              <button className="btn btn-outline" onClick={() => navigate('/login')} type="button">
                Login
              </button>
              <button className="btn btn-primary" onClick={() => navigate('/signup')} type="button">
                Register
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
