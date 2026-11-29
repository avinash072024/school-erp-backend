require('dotenv').config();
const http = require('http');
const env = require('./config/env');
const connectDB = require('./config/db');
const { initSocket } = require('./config/socket');
const app = require('./app');

const startServer = async () => {
    await connectDB();

    const server = http.createServer(app);
    initSocket(server);

    server.listen(env.PORT, () => {
        console.log(`🚀 School ERP API & Socket.io running on http://localhost:${env.PORT}`);
    });

    process.on('unhandledRejection', (err) => {
        console.error('💥 Unhandled Rejection:', err);
        server.close(() => process.exit(1));
    });
};

startServer();