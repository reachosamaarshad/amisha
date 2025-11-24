const mongoose = require('mongoose');

const pullSchema = new mongoose.Schema({
    integrationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Integration', required: true },
    githubId: { type: Number, required: true },
    number: { type: Number, required: true },
    state: { type: String },
    title: { type: String },
    user: { type: Object },
    body: { type: String },
    createdAt: { type: Date },
    updatedAt: { type: Date },
    closedAt: { type: Date },
    mergedAt: { type: Date },
    repoName: { type: String, required: true }
}, { strict: false });

module.exports = mongoose.model('Pull', pullSchema);
