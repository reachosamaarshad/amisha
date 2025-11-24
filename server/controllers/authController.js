const axios = require('axios');
const Integration = require('../models/Integration');

exports.githubLogin = (req, res) => {
    const redirectUri = `https://github.com/login/oauth/authorize?client_id=${process.env.GITHUB_CLIENT_ID}&redirect_uri=${process.env.GITHUB_CALLBACK_URL}&scope=repo,user,read:org`;
    res.redirect(redirectUri);
};

exports.githubCallback = async (req, res) => {
    const { code } = req.query;

    if (!code) {
        return res.status(400).send('No code provided');
    }

    try {
        const response = await axios.post('https://github.com/login/oauth/access_token', {
            client_id: process.env.GITHUB_CLIENT_ID,
            client_secret: process.env.GITHUB_CLIENT_SECRET,
            code
        }, {
            headers: { Accept: 'application/json' }
        });

        const accessToken = response.data.access_token;

        if (!accessToken) {
            return res.status(400).send('Failed to get access token');
        }

        // Get User Details
        const userResponse = await axios.get('https://api.github.com/user', {
            headers: { Authorization: `Bearer ${accessToken}` }
        });

        const userData = userResponse.data;

        // Save or Update Integration
        await Integration.findOneAndUpdate(
            { userId: userData.id },
            {
                userId: userData.id,
                username: userData.login,
                accessToken: accessToken,
                connectedAt: new Date()
            },
            { upsert: true, new: true }
        );

        // Redirect to Frontend with success
        res.redirect('http://localhost:4200/integration?status=success');

    } catch (error) {
        console.error('OAuth Error:', error);
        res.status(500).send('Authentication failed');
    }
};

exports.getAuthStatus = async (req, res) => {
    // In a real app, we'd use a session or JWT. 
    // For this task, we'll assume single user or just fetch the first integration found.
    // Or we could pass the username/ID from frontend if we had a login system.
    // Let's fetch the most recently updated integration.
    try {
        const integration = await Integration.findOne().sort({ connectedAt: -1 });
        if (integration) {
            res.json({ connected: true, username: integration.username, connectedAt: integration.connectedAt });
        } else {
            res.json({ connected: false });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.logout = async (req, res) => {
    try {
        // For this task, we'll remove all integrations or the latest one.
        await Integration.deleteMany({});
        res.json({ message: 'Logged out and integration removed' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
