const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async (retries = 5, delayMs = 3000) => {
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            const conn = await mongoose.connect(env.MONGO_URI, {
                autoIndex: env.NODE_ENV !== 'production',
            });
            console.log(`✅ MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);

            mongoose.connection.on('disconnected', () => {
                console.warn('⚠️ MongoDB disconnected');
            });

            mongoose.connection.on('reconnected', () => {
                console.log('🔄 MongoDB reconnected');
            });

            return conn;
        } catch (err) {
            console.error(`❌ MongoDB connection attempt ${attempt}/${retries} failed: ${err.message}`);
            if (attempt === retries) {
                process.exit(1);
            }
            await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
    }
};

module.exports = connectDB;