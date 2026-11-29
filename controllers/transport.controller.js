const { z } = require('zod');
const TransportRoute = require('../models/TransportRoute.model');
const { ApiError, sendSuccess } = require('../utils/apiResponse');

const routeSchema = z.object({
    routeName: z.string().min(1),
    vehicleNumber: z.string().min(1),
    driverId: z.string().optional(),
    stops: z
        .array(
            z.object({
                name: z.string().min(1),
                pickupTime: z.string().optional(),
                dropTime: z.string().optional(),
                lat: z.number().optional(),
                lng: z.number().optional(),
            })
        )
        .optional(),
});

const listRoutes = async (req, res, next) => {
    try {
        const routes = await TransportRoute.find({ tenantId: req.tenantId }).populate(
            'driverId',
            'name phone'
        );
        return sendSuccess(res, { data: routes });
    } catch (err) {
        next(err);
    }
};

const createRoute = async (req, res, next) => {
    try {
        const parsed = routeSchema.parse(req.body);
        const route = await TransportRoute.create({
            ...parsed,
            tenantId: req.tenantId,
        });
        return sendSuccess(res, { statusCode: 201, message: 'Transport route created', data: route });
    } catch (err) {
        next(err);
    }
};

const updateLocation = async (req, res, next) => {
    try {
        const { lat, lng, speed = 0 } = req.body;
        const route = await TransportRoute.findOneAndUpdate(
            { _id: req.params.id, tenantId: req.tenantId },
            {
                lastLocation: { lat: Number(lat), lng: Number(lng), speed: Number(speed), updatedAt: new Date() },
            },
            { new: true }
        );
        if (!route) return next(new ApiError(404, 'Route not found'));
        return sendSuccess(res, { message: 'Location updated', data: route });
    } catch (err) {
        next(err);
    }
};

module.exports = { listRoutes, createRoute, updateLocation };