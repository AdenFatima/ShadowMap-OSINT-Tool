/**
 * emailRecon.js  —  Route: POST /api/recon/email
 *
 * Accepts an email address from the frontend, proxies the request to the
 * Intelbase API, and returns the aggregated result including data breaches
 * and stealer logs.
 */

'use strict';

const express = require('express');
const jwt = require('jsonwebtoken'); // Added for authentication
const router  = express.Router();
const History = require('../models/History'); // Added History model

const authenticateToken = require('../middleware/auth');

// ─── Route Handler ────────────────────────────────────────────────────────────

// Added authenticateToken middleware to the route
router.post('/', authenticateToken, async (req, res) => {
    const { email } = req.body;

    if (!email || typeof email !== 'string' || !email.includes('@')) {
        return res.status(400).json({ success: false, message: 'A valid email address is required.' });
    }

    const apiKey = process.env.INTELBASE_API_KEY;
    if (!apiKey) {
        console.error('[EmailRecon] INTELBASE_API_KEY is not set in environment variables.');
        return res.status(500).json({ success: false, message: 'API key not configured on server.' });
    }

    let historyRecord; // Declare history record so we can access it in the catch block

    try {
        // 1. CREATE HISTORY RECORD: Mark as "Processing"
        historyRecord = new History({
            userId: req.user.id,
            reconType: 'Email Recon',
            targetQuery: email,
            status: 'Processing'
        });
        await historyRecord.save();

        console.log(`[EmailRecon] Lookup started for: "${email}"`);

        // ─── ORIGINAL API LOGIC STARTS HERE ───
        const response = await fetch('https://api.intelbase.is/lookup/email', {
            method: 'POST',
            headers: {
                'x-api-key':    apiKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email,
                include_data_breaches: true
            })
        });

        const data = await response.json();

        if (!response.ok) {
            console.error(`[EmailRecon] Intelbase API returned ${response.status}:`, data);
            
            // If API fails, mark record as Failed
            if (historyRecord) {
                historyRecord.status = 'Failed';
                await historyRecord.save();
            }
            
            return res.status(response.status).json({
                success: false,
                message: data?.message || `Intelbase API error (HTTP ${response.status})`
            });
        }

        console.log(`[EmailRecon] Lookup completed for: "${email}"`);
        // ─── ORIGINAL API LOGIC ENDS HERE ───

        // 2. UPDATE HISTORY RECORD: Mark as "Completed" and save data
        historyRecord.status = 'Completed';
        historyRecord.results = data;
        await historyRecord.save();

        return res.status(200).json({ success: true, email, data });

    } catch (err) {
        console.error('[EmailRecon] Error calling Intelbase API:', err.message);
        
        // 3. HANDLE FAILURES: Update database if server crashes
        if (historyRecord) {
            historyRecord.status = 'Failed';
            await historyRecord.save();
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to reach the Intelbase API.',
            error:   err.message
        });
    }
});

module.exports = router;