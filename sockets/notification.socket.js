module.exports = (io, socket) => {
    const { tenantId, role, name } = socket.user;

    // Broadcast school-wide announcements (Admin/Staff)
    socket.on('notification:broadcast', ({ title, message, targetRole }) => {
        if (!['SUPER_ADMIN', 'SCHOOL_ADMIN', 'STAFF'].includes(role)) {
            return socket.emit('error:socket', { message: 'Unauthorized to broadcast notices' });
        }
        if (!title || !message) return;

        const payload = {
            type: 'ANNOUNCEMENT',
            title,
            message,
            from: name,
            createdAt: new Date(),
        };

        if (targetRole) {
            io.to(`tenant:${tenantId}:role:${targetRole}`).emit('notification:new', payload);
        } else {
            io.to(`tenant:${tenantId}`).emit('notification:new', payload);
        }
    });
};