const mongoose = require('mongoose');

const repoSchema = new mongoose.Schema({
    integrationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Integration', required: true },
    githubId: { type: Number, required: true },
    name: { type: String, required: true },
    fullName: { type: String, required: true },
    private: { type: Boolean },
    owner: { type: Object }, // Store owner details
    htmlUrl: { type: String },
    description: { type: String },
    language: { type: String },
    stargazersCount: { type: Number },
    watchersCount: { type: Number },
    forksCount: { type: Number }
}, { strict: false });

module.exports = mongoose.model('Repo', repoSchema);
