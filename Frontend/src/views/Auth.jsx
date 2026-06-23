'use client';

import React, { useState, useEffect, useRef } from 'react';
import { navigate } from '../lib/navigation';
import { API_BASE_URL } from '../lib/api';

// ─── OTP Input Component ──────────────────────────────────────────────────────
function OTPInput({ value, onChange }) {
  const inputs = useRef([]);
  const digits = value.split('');

  function handleKey(index, e) {
    if (e.key === 'Backspace') {
      const nd = [...digits];
      if (nd[index]) { nd[index] = ''; onChange(nd.join('')); }
      else if (index > 0) { nd[index - 1] = ''; onChange(nd.join('')); inputs.current[index - 1]?.focus(); }
      return;
    }
    if (e.key === 'ArrowLeft' && index > 0) { inputs.current[index - 1]?.focus(); return; }
    if (e.key === 'ArrowRight' && index < 5) { inputs.current[index + 1]?.focus(); return; }
  }

  function handleChange(index, e) {
    const char = e.target.value.replace(/\D/g, '').slice(-1);
    if (!char) return;
    const nd = [...digits];
    nd[index] = char;
    onChange(nd.join(''));
    if (index < 5) inputs.current[index + 1]?.focus();
  }

  function handlePaste(e) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted) { onChange(pasted.padEnd(6, '').slice(0, 6)); inputs.current[Math.min(pasted.length, 5)]?.focus(); }
    e.preventDefault();
  }

  return (
    <div className="otp-input-group">
      {Array.from({ length: 6 }).map((_, i) => (
        <input key={i} ref={(el) => (inputs.current[i] = el)}
          type="text" inputMode="numeric" maxLength={1}
          value={digits[i] || ''}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKey(i, e)}
          onPaste={handlePaste}
          className={`otp-digit ${digits[i] ? 'filled' : ''}`}
          autoFocus={i === 0}
          aria-label={`OTP digit ${i + 1}`}
        />
      ))}
    </div>
  );
}

// ─── Inline Message Banner ────────────────────────────────────────────────────
function MessageBanner({ message }) {
  if (!message) return null;
  return (
    <div className={`auth-message auth-message--${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>
      <span className="auth-message__icon">{message.type === 'error' ? '✕' : '✓'}</span>
      {message.text}
    </div>
  );
}

// ─── Main Auth Component ──────────────────────────────────────────────────────
export default function Auth({ mode, onAuthChange }) {
  const isSignup = mode === 'signup';

  // Login state
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [rememberMe, setRememberMe] = useState(false);

  // Signup multi-step state — step: 'details' | 'otp'
  const [step, setStep] = useState('details');
  const [signupForm, setSignupForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [otp, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  const [loading, setLoading] = useState(false);
  // message: null | { type: 'error' | 'success', text: string }
  const [message, setMessage] = useState(null);

  const timerRef = useRef(null);

  // Reset message when switching between login/signup
  useEffect(() => { setMessage(null); }, [mode]);

  // Cleanup timer on unmount
  useEffect(() => () => clearInterval(timerRef.current), []);

  function setError(text) { setMessage({ type: 'error', text }); }
  function setSuccess(text) { setMessage({ type: 'success', text }); }
  function clearMessage() { setMessage(null); }

  function startResendTimer() {
    setResendTimer(30);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setResendTimer((t) => {
        if (t <= 1) { clearInterval(timerRef.current); return 0; }
        return t - 1;
      });
    }, 1000);
  }

  // ── Login submit ──────────────────────────────────────────────────────────
  async function handleLoginSubmit(e) {
    e.preventDefault();
    clearMessage();
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginForm.email, password: loginForm.password, rememberMe }),
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || data.msg || 'Login failed. Please check your credentials.');
        return;
      }
      localStorage.setItem('isLoggedIn', 'true');
      if (onAuthChange) onAuthChange(true);
      setSuccess('Login successful! Redirecting…');
      setTimeout(() => navigate('/dashboard'), 800);
    } catch {
      setError('Could not connect to the server. Is your backend running?');
    } finally {
      setLoading(false);
    }
  }

  // ── Signup Step 1: Validate & Send OTP ────────────────────────────────────
  async function handleSendOtp(e) {
    e.preventDefault();
    clearMessage();
    const { name, email, password, confirmPassword } = signupForm;

    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.message || 'Failed to send OTP. Please try again.'); return; }

      setStep('otp');
      setOtp('');
      clearMessage();
      startResendTimer();
    } catch {
      setError('Could not connect to the server. Is your backend running?');
    } finally {
      setLoading(false);
    }
  }

  // ── Signup Step 2: Verify OTP & Create Account ────────────────────────────
  async function handleVerifyOtp(e) {
    e.preventDefault();
    if (otp.length < 6) { setError('Please enter the complete 6-digit OTP.'); return; }

    clearMessage();
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: signupForm.name, email: signupForm.email, password: signupForm.password, otp }),
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) { setError(data.message || 'Verification failed. Please try again.'); return; }

      // ✅ Show success then redirect to LOGIN (not dashboard)
      setSuccess('Account created! Redirecting to login…');
      setTimeout(() => navigate('/login'), 1200);
    } catch {
      setError('Could not connect to the server.');
    } finally {
      setLoading(false);
    }
  }

  // ── Resend OTP ────────────────────────────────────────────────────────────
  async function handleResendOtp() {
    if (resendTimer > 0) return;
    clearMessage();
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: signupForm.email, name: signupForm.name }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.message || 'Failed to resend OTP.'); return; }
      setOtp('');
      setSuccess('A new code has been sent to your email.');
      startResendTimer();
    } catch {
      setError('Could not connect to the server.');
    } finally {
      setLoading(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <main className="auth-page">
      <div className={isSignup ? 'signup-box' : 'login-box'}>

        {/* ── Left panel ── */}
        <div className="left">
          {isSignup && step === 'otp' ? (
            <>
              <h2>Check Your Email</h2>
              <p>We sent a 6-digit verification code to<br /><strong>{signupForm.email}</strong></p>
            </>
          ) : (
            <>
              <h2>{isSignup ? 'Create Account' : 'Welcome Back'}</h2>
              <p>
                {isSignup
                  ? 'Join ShadowMap and discover the power of collaborative cybersecurity.'
                  : 'Login to ShadowMap and enjoy your OSINT experience.'}
              </p>
            </>
          )}
        </div>

        {/* ── Right panel ── */}
        <div className="right">

          {/* ── Shared message banner ── */}
          <MessageBanner message={message} />

          {/* ── LOGIN FORM ── */}
          {!isSignup && (
            <form onSubmit={handleLoginSubmit}>
              <input name="email" type="email" placeholder="Email" value={loginForm.email}
                onChange={(e) => { setLoginForm(f => ({ ...f, email: e.target.value })); clearMessage(); }} required />
              <input name="password" type="password" placeholder="Password" value={loginForm.password}
                onChange={(e) => { setLoginForm(f => ({ ...f, password: e.target.value })); clearMessage(); }} required />
              <div className="options">
                <label className="remember-me">
                  <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                  <span>Remember me</span>
                </label>
                <button className="forgot-password" type="button" onClick={() => navigate('/forgot-password')}>
                  Forgot Password?
                </button>
              </div>
              <button type="submit" disabled={loading}>
                {loading ? 'Please wait…' : 'Login'}
              </button>
              <div className="signup-link">
                Don't have an account?{' '}
                <button type="button" onClick={() => navigate('/signup')}>Sign Up</button>
              </div>
            </form>
          )}

          {/* ── SIGNUP STEP 1: Details ── */}
          {isSignup && step === 'details' && (
            <form onSubmit={handleSendOtp}>
              <input name="name" type="text" placeholder="Username" value={signupForm.name}
                onChange={(e) => { setSignupForm(f => ({ ...f, name: e.target.value })); clearMessage(); }} required />
              <input name="email" type="email" placeholder="Email" value={signupForm.email}
                onChange={(e) => { setSignupForm(f => ({ ...f, email: e.target.value })); clearMessage(); }} required />
              <input name="password" type="password" placeholder="Password (min. 6 chars)" value={signupForm.password}
                onChange={(e) => { setSignupForm(f => ({ ...f, password: e.target.value })); clearMessage(); }} required minLength={6} />
              <input name="confirmPassword" type="password" placeholder="Confirm Password" value={signupForm.confirmPassword}
                onChange={(e) => { setSignupForm(f => ({ ...f, confirmPassword: e.target.value })); clearMessage(); }} required />
              <button type="submit" disabled={loading}>
                {loading ? 'Sending OTP…' : 'Send Verification Code'}
              </button>
              <div className="login-link">
                Already have an account?{' '}
                <button type="button" onClick={() => navigate('/login')}>Log In</button>
              </div>
            </form>
          )}

          {/* ── SIGNUP STEP 2: OTP Verification ── */}
          {isSignup && step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="otp-form">
              <p className="otp-hint">Enter the 6-digit code sent to your inbox.</p>

              <OTPInput value={otp} onChange={(v) => { setOtp(v); clearMessage(); }} />

              <button type="submit" disabled={loading || otp.length < 6} className="otp-verify-btn">
                {loading ? 'Verifying…' : 'Verify & Create Account'}
              </button>

              <div className="otp-resend">
                <button type="button" className="resend-btn" onClick={handleResendOtp}
                  disabled={resendTimer > 0 || loading}>
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend Code'}
                </button>
                <button type="button" className="back-btn"
                  onClick={() => { setStep('details'); setOtp(''); clearMessage(); }}>
                  ← Change Email
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </main>
  );
}
