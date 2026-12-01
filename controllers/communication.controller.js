const { z } = require('zod');
const Notice = require('../models/Notice.model');
const Message = require('../models/Message.model');
const { getIO } = require('../config/socket');
const { ApiError, sendSuccess } = require('../utils/apiResponse');

const createNoticeSchema = z.object({
    title: z.string().min(2),
    content: z.string().min(2),
    category: z.enum(['GENERAL', 'ACADEMIC', 'FEE', 'TRANSPORT', 'EVENT']).default('GENERAL'),
    targetRole: z.enum(['ALL', 'SCHOOL_ADMIN', 'TEACHING STAFF', 'NON-TEACHING STAFF', 'PARENT', 'DRIVER']).default('ALL'),
    isPinned: z.boolean().optional().default(false),
});

// --- NOTICES / ANNOUNCEMENTS ---
const listNotices = async (req, res, next) => {
    try {
        const filter = { tenantId: req.tenantId };

        // Non-admin users see notices targeted to 'ALL' or their specific role
        if (!['SUPER_ADMIN', 'SCHOOL_ADMIN'].includes(req.user.role)) {
            filter.targetRole = { $in: ['ALL', req.user.role] };
        } else if (req.query.targetRole && req.query.targetRole !== 'ALL') {
            filter.targetRole = req.query.targetRole;
        }

        const notices = await Notice.find(filter)
            .populate('createdBy', 'name role')
            .sort({ isPinned: -1, createdAt: -1 });

        return sendSuccess(res, { data: notices });
    } catch (err) {
        next(err);
    }
};

const createNotice = async (req, res, next) => {
    try {
        const parsed = createNoticeSchema.parse(req.body);
        const notice = await Notice.create({
            ...parsed,
            tenantId: req.tenantId,
            createdBy: req.user._id,
        });

        const populated = await notice.populate('createdBy', 'name role');

        // Broadcast live alert & notice event via Socket.io
        try {
            const io = getIO();
            const targetRoom =
                parsed.targetRole === 'ALL'
                    ? `tenant:${req.tenantId}`
                    : `tenant:${req.tenantId}:role:${parsed.targetRole}`;

            io.to(targetRoom).emit('notification:new', {
                type: 'ANNOUNCEMENT',
                title: parsed.title,
                message: parsed.content,
                from: req.user.name,
                createdAt: notice.createdAt,
            });

            io.to(targetRoom).emit('notice:new', populated);
        } catch (_) { }

        return sendSuccess(res, { statusCode: 201, message: 'Notice published', data: populated });
    } catch (err) {
        next(err);
    }
};

const deleteNotice = async (req, res, next) => {
    try {
        const notice = await Notice.findOneAndDelete({ _id: req.params.id, tenantId: req.tenantId });
        if (!notice) return next(new ApiError(404, 'Notice not found'));
        return sendSuccess(res, { message: 'Notice deleted' });
    } catch (err) {
        next(err);
    }
};

// --- CHAT HISTORY ---
const listRoomMessages = async (req, res, next) => {
    try {
        const roomName = (req.query.room || 'school-general').trim();
        const scopedRoom = `tenant:${req.tenantId}:room:${roomName}`;
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

        const docs = await Message.find({ tenantId: req.tenantId, room: scopedRoom })
            .populate('senderId', 'name role')
            .sort({ createdAt: -1 })
            .limit(limit);

        const formatted = docs.reverse().map((m) => ({
            id: m._id,
            room: roomName,
            senderId: m.senderId?._id || m.senderId,
            senderName: m.senderId?.name || 'User',
            senderRole: m.senderId?.role || '',
            content: m.content,
            createdAt: m.createdAt,
        }));

        return sendSuccess(res, { data: formatted });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    listNotices,
    createNotice,
    deleteNotice,
    listRoomMessages,
};