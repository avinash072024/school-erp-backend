const TransportRoute = require('../models/TransportRoute.model');

module.exports = (io, socket) => {
    const { tenantId, role } = socket.user;

    socket.on('gps:subscribe', ({ routeId }) => {
        if (!routeId) return;
        socket.join(`tenant:${tenantId}:route:${routeId}`);
    });

    socket.on('gps:location', async ({ routeId, lat, lng, speed = 0, heading = 0 }) => {
        if (!['DRIVER', 'SCHOOL_ADMIN', 'SUPER_ADMIN'].includes(role)) {
            return socket.emit('error:socket', { message: 'Only drivers/admins can stream GPS' });
        }
        if (!routeId || typeof lat !== 'number' || typeof lng !== 'number') return;

        const updatedAt = new Date();
        const gpsPayload = { routeId, lat, lng, speed, heading, updatedAt };

        io.to(`tenant:${tenantId}:route:${routeId}`).emit('gps:location', gpsPayload);
        io.to(`tenant:${tenantId}:role:SCHOOL_ADMIN`).emit('gps:location', gpsPayload);

        try {
            await TransportRoute.findOneAndUpdate(
                { _id: routeId, tenantId },
                { lastLocation: { lat, lng, speed, updatedAt } }
            );
        } catch (_) {
            // Avoid crashing stream on transient DB errors
        }
    });
};