const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Message = require('../models/Message');

// Route: POST /api/contact
router.post('/', async (req, res) => {
    try {
        const { name, email, message } = req.body;
        let userId = null;

        // Input Validation
        const MAX_LEN = { name: 100, email: 254, message: 2000 };
        if (!name || name.length > MAX_LEN.name) {
            return res.status(400).json({ error: 'Invalid name' });
        }
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > MAX_LEN.email) {
            return res.status(400).json({ error: 'Invalid email' });
        }
        if (!message || message.length > MAX_LEN.message) {
            return res.status(400).json({ error: 'Message too long' });
        }

        // Try to get the userId from the cookie if the user is logged in
        const token = req.cookies?.token;
        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                userId = decoded.user.id;
            } catch (err) {
                // Token invalid or expired, just save as a guest (userId = null)
                console.log("Contact Route: Token invalid, saving as guest.");
            }
        }

        const newMessage = new Message({
            userId,
            name,
            email,
            message
        });

        await newMessage.save();
        res.status(201).json({ msg: 'Message sent successfully!' });

    } catch (err) {
        console.error("Contact Form Error:", err.message);
        res.status(500).json({ error: 'Server Error' });
    }
});

module.exports = router;