const mongoose = require('mongoose');

const integrationSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true }, // GitHub User ID
    username: { type: String, required: true },
    accessToken: { type: String, required: true },
    connectedAt: { type: Date, default: Date.now },
    lastSyncedAt: { type: Date }
});

module.exports = mongoose.model('Integration', integrationSchema);
