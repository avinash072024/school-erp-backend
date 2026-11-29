const Message = require('../models/Message.model');

module.exports = (io, socket) => {
    const { id: userId, tenantId, name, role } = socket.user;

    socket.on('chat:join', ({ room }) => {
        if (!room) return;
        const scopedRoom = `tenant:${tenantId}:room:${room}`;
        socket.join(scopedRoom);
    });

    socket.on('chat:message', async ({ room, content, recipientId }) => {
        try {
            if (!room || !content || !content.trim()) return;
            const scopedRoom = `tenant:${tenantId}:room:${room}`;

            const msg = await Message.create({
                tenantId,
                senderId: userId,
                recipientId: recipientId || undefined,
                room: scopedRoom,
                content: content.trim(),
                readBy: [userId],
            });

            const payload = {
                id: msg._id,
                room,
                senderId: userId,
                senderName: name,
                senderRole: role,
                content: msg.content,
                createdAt: msg.createdAt,
            };

            io.to(scopedRoom).emit('chat:message', payload);
            if (recipientId) {
                io.to(`user:${recipientId}`).emit('notification:new', {
                    type: 'CHAT',
                    title: `New message from ${name}`,
                    message: msg.content,
                    createdAt: msg.createdAt,
                });
            }
        } catch (err) {
            socket.emit('error:socket', { message: 'Failed to send chat message' });
        }
    });
};