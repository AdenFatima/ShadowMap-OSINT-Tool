const jwt = require('jsonwebtoken');
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { randomInt } = require('crypto');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');

// ─── In-Memory OTP Stores ───────────────────────────────────────────────────
// Signup OTPs:  { email: { otp, name, expiresAt } }
const otpStore = new Map();
// Password-reset OTPs: { email: { otp, expiresAt } }
const resetOtpStore = new Map();

// ─── Helpers ────────────────────────────────────────────────────────────────
function generateOTP() {
    return randomInt(100000, 1000000).toString();
}

const authenticateToken = require('../middleware/auth');

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,                   // 10 attempts per IP
    message: { error: 'Too many login attempts, please try again later.' }
});

// ─── Route: POST /api/auth/send-otp ─────────────────────────────────────────
// Generates an OTP, stores it, and emails it via Google Apps Script
router.post('/send-otp', async (req, res) => {
    try {
        const { email, name } = req.body;

        if (!email || !name) {
            return res.status(400).json({ message: 'Email and name are required.' });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'A user with this email already exists.' });
        }

        // Rate limiting: prevent re-sending if OTP was issued within last 30 seconds
        const existing = otpStore.get(email.toLowerCase());
        if (existing && (existing.expiresAt - 14 * 60 * 1000) > Date.now()) {
            // OTP was issued less than 60 seconds ago
            const elapsed = Date.now() - (existing.expiresAt - 15 * 60 * 1000);
            if (elapsed < 30 * 1000) {
                return res.status(429).json({ message: 'Please wait 30 seconds before requesting another OTP.' });
            }
        }

        // Generate and store OTP
        const otp = generateOTP();
        const expiresAt = Date.now() + 15 * 60 * 1000; // 15 minutes
        otpStore.set(email.toLowerCase(), { otp, name, expiresAt, attempts: 0 });

        // Call Google Apps Script to send email
        const scriptUrl = process.env.GOOGLE_SCRIPT_URL;
        const apiKey = process.env.GOOGLE_SCRIPT_API_KEY;

        const scriptResponse = await fetch(scriptUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey, to: email, otp, name })
        });

        const scriptData = await scriptResponse.json();

        if (!scriptResponse.ok || !scriptData.success) {
            console.error('Google Script error:', scriptData);
            return res.status(502).json({ message: 'Failed to send OTP email. Please try again.' });
        }

        console.log(`OTP sent for signup: ${email.substring(0, 2)}***@${email.split('@')[1]}`);
        res.json({ message: 'OTP sent to your email address. It expires in 15 minutes.' });

    } catch (err) {
        console.error('Send OTP Error:', err.message);
        res.status(500).json({ message: 'Server error while sending OTP.' });
    }
});

// ─── Route: POST /api/auth/forgot-password ─────────────────────────────────
// Sends a password-reset OTP (purpose='reset') to the given email
router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ message: 'Email is required.' });

        // Only send OTP if user exists (don't leak whether email is registered)
        const user = await User.findOne({ email });
        if (!user) {
            // Respond the same way to avoid email enumeration
            return res.json({ message: 'If that email is registered, an OTP has been sent.' });
        }

        // Rate limiting: 30 s between reset OTPs for the same email
        const existing = resetOtpStore.get(email.toLowerCase());
        if (existing) {
            const elapsed = Date.now() - (existing.expiresAt - 15 * 60 * 1000);
            if (elapsed < 30 * 1000) {
                return res.status(429).json({ message: 'Please wait 30 seconds before requesting another OTP.' });
            }
        }

        const otp = generateOTP();
        const expiresAt = Date.now() + 15 * 60 * 1000; // 15 minutes
        resetOtpStore.set(email.toLowerCase(), { otp, expiresAt, attempts: 0 });

        // Call Google Apps Script with purpose='reset'
        const scriptUrl = process.env.GOOGLE_SCRIPT_URL;
        const apiKey   = process.env.GOOGLE_SCRIPT_API_KEY;

        const scriptRes = await fetch(scriptUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey, to: email, otp, name: user.name, purpose: 'reset' })
        });
        const scriptData = await scriptRes.json();

        if (!scriptRes.ok || !scriptData.success) {
            console.error('Google Script error (reset):', scriptData);
            return res.status(502).json({ message: 'Failed to send OTP email. Please try again.' });
        }

        console.log(`Password-reset OTP sent: ${email.substring(0, 2)}***@${email.split('@')[1]}`);
        res.json({ message: 'If that email is registered, an OTP has been sent.' });

    } catch (err) {
        console.error('Forgot Password Error:', err.message);
        res.status(500).json({ message: 'Server error.' });
    }
});

// ─── Route: POST /api/auth/reset-password ───────────────────────────────────
// Verifies the reset OTP and sets a new password
router.post('/reset-password', async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;

        if (!email || !otp || !newPassword) {
            return res.status(400).json({ message: 'Email, OTP, and new password are required.' });
        }
        if (newPassword.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters.' });
        }

        const stored = resetOtpStore.get(email.toLowerCase());
        if (!stored) {
            return res.status(400).json({ message: 'No OTP found for this email. Please request a new one.' });
        }
        if (Date.now() > stored.expiresAt) {
            resetOtpStore.delete(email.toLowerCase());
            return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
        }

        if (stored.attempts >= 5) {
            resetOtpStore.delete(email.toLowerCase());
            return res.status(429).json({ message: 'Too many attempts. Please request a new OTP.' });
        }

        if (stored.otp !== otp) {
            stored.attempts++;
            return res.status(400).json({ message: 'Invalid OTP. Please try again.' });
        }

        // Update the password
        const salt = await bcrypt.genSalt(10);
        const hashed = await bcrypt.hash(newPassword, salt);
        await User.findOneAndUpdate({ email }, { password: hashed });

        resetOtpStore.delete(email.toLowerCase());
        console.log(`Password reset successful: ${email.substring(0, 2)}***@${email.split('@')[1]}`);

        res.json({ message: 'Password reset successfully! You can now log in.' });

    } catch (err) {
        console.error('Reset Password Error:', err.message);
        res.status(500).json({ message: 'Server error.' });
    }
});

// ─── Route: POST /api/auth/signup ──────────────────────────────────────────
// Verifies the OTP and creates the account
router.post('/signup', async (req, res) => {
    try {
        const { name, email, password, otp } = req.body;

        // 1. Validate OTP was provided
        if (!otp) {
            return res.status(400).json({ message: 'OTP is required.' });
        }

        // 2. Look up stored OTP
        const stored = otpStore.get(email.toLowerCase());
        if (!stored) {
            return res.status(400).json({ message: 'No OTP found for this email. Please request a new one.' });
        }

        // 3. Check expiry
        if (Date.now() > stored.expiresAt) {
            otpStore.delete(email.toLowerCase());
            return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
        }

        // 4. Verify OTP
        if (stored.attempts >= 5) {
            otpStore.delete(email.toLowerCase());
            return res.status(429).json({ message: 'Too many attempts. Please request a new OTP.' });
        }

        if (stored.otp !== otp) {
            stored.attempts++;
            return res.status(400).json({ message: 'Invalid OTP. Please try again.' });
        }

        // 5. Check user doesn't already exist
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ message: 'A user with this email already exists.' });
        }

        // 6. Hash password and create user
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        user = new User({ name, email, password: hashedPassword });
        await user.save();

        // 7. Clean up OTP store
        otpStore.delete(email.toLowerCase());

        // 8. Issue JWT
        const payload = { user: { id: user.id } };
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
            maxAge: 3600000
        });

        res.status(201).json({ message: 'Account created successfully!' });

    } catch (err) {
        console.error('Signup Error:', err.message);
        res.status(500).send('Server Error');
    }
});

// ─── Route: POST /api/auth/login ───────────────────────────────────────────
router.post('/login', loginLimiter, async (req, res) => {
    const { email, password, rememberMe } = req.body;
    try {
        let user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: 'Invalid Credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });

        const payload = { user: { id: user.id } };

        const jwtExpire = rememberMe ? '3d' : '1h';
        const cookieExpire = rememberMe ? 3 * 24 * 60 * 60 * 1000 : 3600000;

        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: jwtExpire });

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
            maxAge: cookieExpire
        });

        res.json({ msg: 'Logged in successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// ─── Route: GET /api/auth/profile ──────────────────────────────────────────
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }
        res.json(user);
    } catch (err) {
        console.error('Profile Fetch Error:', err.message);
        res.status(500).send('Server Error');
    }
});

// ─── Route: POST /api/auth/logout ──────────────────────────────────────────
router.post('/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ msg: 'Logged out successfully' });
});

// ─── Route: PUT /api/auth/profile ──────────────────────────────────────────
router.put('/profile', authenticateToken, async (req, res) => {
    const { name, email, password } = req.body;
    try {
        let user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        if (name) user.name = name;
        if (email) user.email = email;

        if (password) {
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(password, salt);
        }

        await user.save();
        res.json({ message: 'Profile updated successfully!' });

    } catch (err) {
        console.error('Profile Update Error:', err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;