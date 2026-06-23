const mongoose = require('mongoose');

const HistorySchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Links this record to the specific analyst
        required: true
    },
    reconType: {
        type: String,
        enum: ['Username Recon', 'Email Recon', 'Image Recon'],
        required: true
    },
    targetQuery: {
        type: String,
        required: true // e.g., "@adenfatima" or "target@email.com"
    },
    status: {
        type: String,
        enum: ['Processing', 'Completed', 'Failed'],
        default: 'Processing'
    },
    results: {
        type: mongoose.Schema.Types.Mixed, // Allows you to store any JSON scraper output here
        default: {}
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('History', HistorySchema);