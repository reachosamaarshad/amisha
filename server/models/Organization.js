const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({
    integrationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Integration', required: true },
    githubId: { type: Number, required: true },
    login: { type: String, required: true },
    avatarUrl: { type: String },
    description: { type: String },
    url: { type: String }
}, { strict: false }); // Allow flexible schema for other fields

module.exports = mongoose.model('Organization', organizationSchema);
