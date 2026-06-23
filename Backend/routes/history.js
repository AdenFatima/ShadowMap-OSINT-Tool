const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const History = require('../models/History');

const authenticateToken = require('../middleware/auth');

// Route: GET /api/history
router.get('/', authenticateToken, async (req, res) => {
    console.log(`\n[History Route] Dashboard is requesting history for User ID: ${req.user.id}`);
    
    try {
        // ADDED .select('-results') to strip out the heavy data!
        const historyRecords = await History.find({ userId: req.user.id })
                                            .select('-results')
                                            .sort({ timestamp: -1 });
                                            
        console.log(`[History Route] Found ${historyRecords.length} records for this user.`);
        res.json(historyRecords);
    } catch (err) {
        console.error("[History Route] Error fetching data:", err.message);
        res.status(500).send("Server Error");
    }
});

// NEW Route: DELETE /api/history
// Deletes all history records for the authenticated user
router.delete('/', authenticateToken, async (req, res) => {
    try {
        await History.deleteMany({ userId: req.user.id });
        res.json({ msg: 'History cleared successfully' });
    } catch (err) {
        console.error("[History Route] Error clearing data:", err.message);
        res.status(500).send("Server Error");
    }
});

// Route: GET /api/history/debug - REMOVED for security reasons.
// This endpoint was exposing all user history without authentication.
// router.get('/debug', async (req, res) => {
//     try {
//         const allRecords = await History.find({});
//         res.json({ totalRecords: allRecords.length, data: allRecords });
//     } catch (err) {
//         res.status(500).json({ error: err.message });
//     }
// });

module.exports = router;