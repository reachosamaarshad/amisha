const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    integrationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Integration', required: true },
    githubId: { type: Number, required: true },
    login: { type: String, required: true },
    avatarUrl: { type: String },
    htmlUrl: { type: String },
    type: { type: String }
}, { strict: false });

module.exports = mongoose.model('User', userSchema);
