/**
 * username.js  —  Route: POST /api/recon/username
 *
 * Accepts a username from the frontend, dispatches all platform scrapers
 * in parallel via the dynamic thread pool, and returns a single aggregated
 * JSON response once every scraper thread has completed.
 */

'use strict';

const express = require('express');
const path    = require('path');
const jwt     = require('jsonwebtoken'); // Added for authentication
const router  = express.Router();

// ─── Thread Pool & Database Models ───────────────────────────────────────────
const { pool } = require('../threadPool');
const History  = require('../models/History');

const authenticateToken = require('../middleware/auth');

// ─── Scraper Registry ────────────────────────────────────────────────────────
const SCRAPERS_DIR = path.resolve(__dirname, '../scrapers');

const USERNAME_SCRAPERS = [
    {
        scraperModulePath: path.join(SCRAPERS_DIR, 'githubScraper.js'),
        fnName:            'checkGitHubUser',
        label:             'GitHub'
    },
    {
        scraperModulePath: path.join(SCRAPERS_DIR, 'xScraper.js'),
        fnName:            'checkXUser',
        label:             'X (Twitter)'
    },
    {
        scraperModulePath: path.join(SCRAPERS_DIR, 'redditScraper.js'),
        fnName:            'checkRedditUser',
        label:             'Reddit'
    },
    {
        scraperModulePath: path.join(SCRAPERS_DIR, 'pinterestScraper.js'),
        fnName:            'checkPinterestUser',
        label:             'Pinterest'
    },
    {
        scraperModulePath: path.join(SCRAPERS_DIR, 'chessScraper.js'),
        fnName:            'checkChessComUser',
        label:             'Chess.com'
    },
    {
        scraperModulePath: path.join(SCRAPERS_DIR, 'instagramScraper.js'),
        fnName:            'checkInstagramUser',
        label:             'Instagram'
    }
];

// ─── Input Validation ─────────────────────────────────────────────────────────
function validateUsername(raw) {
    if (typeof raw !== 'string' || raw.trim().length === 0) {
        return { valid: false, error: 'Username is required and must be a non-empty string.' };
    }
    const username = raw.trim();
    if (username.length > 100) {
        return { valid: false, error: 'Username must be 100 characters or fewer.' };
    }
    if (/[<>"'`\\\/]/.test(username)) {
        return { valid: false, error: 'Username contains invalid characters.' };
    }
    return { valid: true, username };
}

// ─── Route Handler ────────────────────────────────────────────────────────────

// Notice we added `authenticateToken` right after '/'
router.post('/', authenticateToken, async (req, res) => {
    const startTime = Date.now();

    // 1. Validate input
    const validation = validateUsername(req.body?.username);
    if (!validation.valid) {
        return res.status(400).json({ success: false, message: validation.error });
    }

    const { username } = validation;
    let historyRecord; // We declare this here so we can access it if the scrapers fail

    try {
        // 2. CREATE HISTORY RECORD: Mark it as "Processing" in the database
        historyRecord = new History({
            userId: req.user.id,
            reconType: 'Username Recon',
            targetQuery: username,
            status: 'Processing'
        });
        await historyRecord.save();

        console.log(`[UsernameRoute] Search started for: "${username}" | Dispatching scrapers...`);

        // 3. Dispatch all scrapers into the pool simultaneously.
        const results = await pool.runAll(USERNAME_SCRAPERS, username);

        const elapsed = Date.now() - startTime;
        console.log(`[UsernameRoute] All ${results.length} scrapers completed in ${elapsed}ms for "${username}"`);

        // 4. Build the unified response
        const response = {
            success:         true,
            username,
            scannedAt:       new Date().toISOString(),
            elapsedMs:       elapsed,
            totalPlatforms:  results.length,
            foundOnCount:    results.filter(r => r.exists).length,
            threadPoolStats: pool.stats,
            results
        };

        // 5. UPDATE HISTORY RECORD: Mark as "Completed" and attach the scraped data
        historyRecord.status = 'Completed';
        historyRecord.results = response; 
        await historyRecord.save();

        // 6. Send the final data back to the frontend
        return res.status(200).json(response);

    } catch (err) {
        console.error('[UsernameRoute] Unexpected aggregation error:', err);
        
        // 7. HANDLE FAILURES: If the scraper crashes, update the database to show "Failed"
        if (historyRecord) {
            historyRecord.status = 'Failed';
            await historyRecord.save();
        }

        return res.status(500).json({
            success: false,
            message: 'An internal error occurred during the username scan.',
            error:   err.message
        });
    }
});

// ─── Health / Diagnostics Endpoint ───────────────────────────────────────────
router.get('/status', authenticateToken, (req, res) => {
    return res.json({
        success:           true,
        registeredScrapers: USERNAME_SCRAPERS.map(s => ({
            platform: s.label,
            function: s.fnName
        })),
        threadPoolStats:   pool.stats
    });
});

module.exports = router;