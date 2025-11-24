const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
    try {
        // Try connecting to the URI in .env, or fallback if needed (though app.js handles fallback logic, we might need to replicate or just try localhost)
        // Since app.js started in-memory DB, we might need to know the URI. 
        // BUT, if the app is running in-memory, we can't easily connect from a separate process unless we know the port.
        // However, if the user has a local mongo, we connect to that.
        // Let's try the default URI first.
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/github-integration');
        console.log('Connected to MongoDB');

        const collections = ['integrations', 'organizations', 'repos', 'commits', 'pulls', 'issues', 'changelogs', 'users'];
        for (const col of collections) {
            const count = await mongoose.connection.db.collection(col).countDocuments();
            console.log(`${col}: ${count}`);
        }
        process.exit(0);
    } catch (err) {
        console.error('Could not connect:', err);
        process.exit(1);
    }
};

connectDB();
