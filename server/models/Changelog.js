const mongoose = require('mongoose');

const changelogSchema = new mongoose.Schema({
    integrationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Integration' },
    githubId: String,
    issueNumber: Number,
    event: String,
    actor: Object,
    commitId: String,
    createdAt: Date,
    repoName: String
}, { strict: false });

module.exports = mongoose.model('Changelog', changelogSchema);
