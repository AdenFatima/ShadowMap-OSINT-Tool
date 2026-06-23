'use client';

import React, { useState, useRef, useEffect } from 'react';
import { navigate } from '../lib/navigation';
import { API_BASE_URL } from '../lib/api';

// ─── Reusable OTP Input ───────────────────────────────────────────────────────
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

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ForgotPassword() {
  // step: 'email' | 'otp' | 'newpass' | 'done'
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => () => clearInterval(timerRef.current), []);

  function startResendTimer() {
    setResendTimer(30);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setResendTimer((t) => { if (t <= 1) { clearInterval(timerRef.current); return 0; } return t - 1; });
    }, 1000);
  }

  // ── Step 1: Send reset OTP ────────────────────────────────────────────────
  async function handleSendOtp(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || 'Failed to send OTP.'); return; }
      // Always advance to OTP step (even if email not found, to prevent enumeration)
      setStep('otp');
      setOtp('');
      startResendTimer();
    } catch {
      setError('Could not connect to the server.');
    } finally {
      setLoading(false);
    }
  }

  // ── Step 2: Verify OTP ────────────────────────────────────────────────────
  async function handleVerifyOtp(e) {
    e.preventDefault();
    if (otp.length < 6) { setError('Please enter the complete 6-digit OTP.'); return; }
    setError('');
    // We just advance to the new-password step; the OTP will be verified on final submit
    setStep('newpass');
  }

  // ── Step 3: Set new password ──────────────────────────────────────────────
  async function handleResetPassword(e) {
    e.preventDefault();
    if (newPassword !== confirmPassword) { setError('Passwords do not match.'); return; }
    if (newPassword.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || 'Password reset failed.'); return; }
      setStep('done');
    } catch {
      setError('Could not connect to the server.');
    } finally {
      setLoading(false);
    }
  }

  // ── Resend OTP ─────────────────────────────────────────────────────────────
  async function handleResend() {
    if (resendTimer > 0) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.ok) { setOtp(''); startResendTimer(); }
      else { const d = await res.json(); setError(d.message || 'Failed to resend.'); }
    } catch {
      setError('Could not connect to the server.');
    } finally {
      setLoading(false);
    }
  }

  // ── Step metadata ──────────────────────────────────────────────────────────
  const stepMeta = {
    email:   { icon: '🔑', title: 'Forgot Password?', sub: 'Enter your registered email and we\'ll send a 6-digit reset code.' },
    otp:     { icon: '📨', title: 'Check Your Email', sub: `We sent a reset code to ${email}` },
    newpass: { icon: '🔒', title: 'Set New Password', sub: 'OTP verified! Choose a strong new password.' },
    done:    { icon: '✅', title: 'Password Reset!', sub: 'Your password has been updated. You can now log in.' },
  };
  const meta = stepMeta[step];

  return (
    <main className="auth-page">
      <div className="fp-box">
        {/* ── Progress Indicator ── */}
        {step !== 'done' && (
          <div className="fp-steps">
            {['email', 'otp', 'newpass'].map((s, i) => (
              <React.Fragment key={s}>
                <div className={`fp-step-dot ${step === s ? 'active' : (['otp', 'newpass', 'done'].indexOf(step) > ['email', 'otp', 'newpass'].indexOf(s) ? 'done-dot' : '')}`}>
                  {['otp', 'newpass', 'done'].indexOf(step) > ['email', 'otp', 'newpass'].indexOf(s) ? '✓' : i + 1}
                </div>
                {i < 2 && <div className={`fp-step-line ${['otp', 'newpass', 'done'].indexOf(step) > i ? 'done-line' : ''}`} />}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* ── Header ── */}
        <div className="fp-header">
          <span className="fp-icon">{meta.icon}</span>
          <h2>{meta.title}</h2>
          <p>{meta.sub}</p>
        </div>

        {/* ── Error Message ── */}
        {error && <p className="otp-error fp-error">{error}</p>}

        {/* ── STEP 1: Email ── */}
        {step === 'email' && (
          <form onSubmit={handleSendOtp} className="fp-form">
            <div className="fp-input-wrap">
              <span className="fp-input-icon">✉</span>
              <input
                type="email" placeholder="Enter your email address"
                value={email} onChange={(e) => setEmail(e.target.value)}
                required autoFocus
              />
            </div>
            <button type="submit" className="fp-btn-primary" disabled={loading}>
              {loading ? 'Sending...' : 'Send Reset Code'}
            </button>
            <button type="button" className="fp-back-link" onClick={() => navigate('/login')}>
              ← Back to Login
            </button>
          </form>
        )}

        {/* ── STEP 2: OTP ── */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="fp-form otp-form">
            <p className="otp-hint">Enter the 6-digit code sent to your inbox.</p>
            <OTPInput value={otp} onChange={(v) => { setOtp(v); setError(''); }} />
            <button type="submit" className="fp-btn-primary otp-verify-btn" disabled={otp.length < 6 || loading}>
              {loading ? 'Verifying...' : 'Verify Code'}
            </button>
            <div className="otp-resend fp-resend-row">
              <button type="button" className="resend-btn" onClick={handleResend}
                disabled={resendTimer > 0 || loading}>
                {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend Code'}
              </button>
              <button type="button" className="back-btn" onClick={() => { setStep('email'); setOtp(''); setError(''); }}>
                ← Change Email
              </button>
            </div>
          </form>
        )}

        {/* ── STEP 3: New Password ── */}
        {step === 'newpass' && (
          <form onSubmit={handleResetPassword} className="fp-form">
            <div className="fp-input-wrap">
              <span className="fp-input-icon">🔒</span>
              <input
                type={showPwd ? 'text' : 'password'}
                placeholder="New password (min. 6 chars)"
                value={newPassword}
                onChange={(e) => { setNewPassword(e.target.value); setError(''); }}
                required minLength={6} autoFocus
              />
              <button type="button" className="fp-eye" onClick={() => setShowPwd(s => !s)}
                aria-label="Toggle password visibility">
                {showPwd ? '🙈' : '👁️'}
              </button>
            </div>
            <div className="fp-input-wrap">
              <span className="fp-input-icon">🔒</span>
              <input
                type={showPwd ? 'text' : 'password'}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); setError(''); }}
                required
              />
            </div>

            {/* Password strength indicator */}
            {newPassword && (
              <div className="fp-strength">
                <div className="fp-strength-bar">
                  {[1, 2, 3, 4].map((level) => (
                    <div key={level}
                      className={`fp-strength-seg ${getStrength(newPassword) >= level ? `strength-${getStrength(newPassword)}` : ''}`}
                    />
                  ))}
                </div>
                <span className="fp-strength-label">{['', 'Weak', 'Fair', 'Good', 'Strong'][getStrength(newPassword)]}</span>
              </div>
            )}

            <button type="submit" className="fp-btn-primary" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}

        {/* ── STEP 4: Done ── */}
        {step === 'done' && (
          <div className="fp-done">
            <div className="fp-done-pulse" />
            <p className="fp-done-msg">You're all set! Your password has been changed successfully.</p>
            <button className="fp-btn-primary" onClick={() => navigate('/login')}>
              Go to Login
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

// ─── Password Strength Helper ─────────────────────────────────────────────────
function getStrength(pwd) {
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 10) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd) && /[^a-zA-Z0-9]/.test(pwd)) score++;
  return score;
}
