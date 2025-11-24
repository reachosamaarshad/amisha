const mongoose = require('mongoose');

const issueSchema = new mongoose.Schema({
    integrationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Integration', required: true },
    githubId: { type: Number, required: true },
    number: { type: Number, required: true },
    title: { type: String },
    user: { type: Object },
    state: { type: String },
    body: { type: String },
    createdAt: { type: Date },
    updatedAt: { type: Date },
    closedAt: { type: Date },
    repoName: { type: String, required: true }
}, { strict: false });

module.exports = mongoose.model('Issue', issueSchema);
