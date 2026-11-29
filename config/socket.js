const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('./env');
const User = require('../models/User.model');
const registerChatSocket = require('../sockets/chat.socket');
const registerNotificationSocket = require('../sockets/notification.socket');
const registerGpsSocket = require('../sockets/gps.socket');

let ioInstance = null;

const initSocket = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: env.CLIENT_URL.split(',').map((o) => o.trim()),
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });

    // Authenticate Socket.io connections using JWT
    io.use(async (socket, next) => {
        try {
            const token =
                socket.handshake.auth?.token ||
                socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

            if (!token) {
                return next(new Error('Authentication token missing'));
            }

            const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
            const user = await User.findById(decoded.sub).select('-password');

            if (!user || !user.isActive) {
                return next(new Error('User not found or inactive'));
            }

            socket.user = {
                id: user._id.toString(),
                tenantId: user.tenantId.toString(),
                role: user.role,
                name: user.name,
                email: user.email,
            };
            next();
        } catch (err) {
            next(new Error('Invalid or expired socket token'));
        }
    });

    io.on('connection', (socket) => {
        const { id, tenantId, role, name } = socket.user;
        console.log(`🔌 Socket connected: ${name} (${role}) [${socket.id}]`);

        // Join scoped tenant, role, and personal rooms
        socket.join(`tenant:${tenantId}`);
        socket.join(`tenant:${tenantId}:role:${role}`);
        socket.join(`user:${id}`);

        // Register domain socket handlers
        registerChatSocket(io, socket);
        registerNotificationSocket(io, socket);
        registerGpsSocket(io, socket);

        socket.on('disconnect', (reason) => {
            console.log(`🔌 Socket disconnected: ${name} [${socket.id}] (${reason})`);
        });
    });

    ioInstance = io;
    return io;
};

const getIO = () => {
    if (!ioInstance) {
        throw new Error('Socket.io has not been initialized yet');
    }
    return ioInstance;
};

module.exports = { initSocket, getIO };