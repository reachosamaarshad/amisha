const mongoose = require('mongoose');

const commitSchema = new mongoose.Schema({
    integrationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Integration', required: true },
    sha: { type: String, required: true },
    nodeId: { type: String },
    commit: { type: Object }, // Store nested commit object
    author: { type: Object },
    committer: { type: Object },
    htmlUrl: { type: String },
    repoName: { type: String, required: true } // To link back to repo
}, { strict: false });

module.exports = mongoose.model('Commit', commitSchema);
