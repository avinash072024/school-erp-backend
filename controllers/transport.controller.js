const { z } = require('zod');
const TransportRoute = require('../models/TransportRoute.model');
const Student = require('../models/Student.model');
const { getIO } = require('../config/socket');
const { ApiError, sendSuccess } = require('../utils/apiResponse');

const stopSchema = z.object({
  name: z.string().min(1),
  pickupTime: z.string().optional(),
  dropTime: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

const routeSchema = z.object({
  routeName: z.string().min(1),
  vehicleNumber: z.string().min(1),
  driverId: z.string().optional(),
  stops: z.array(stopSchema).optional(),
  isActive: z.boolean().optional(),
});

const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  speed: z.number().min(0).optional().default(0),
  heading: z.number().min(0).max(360).optional().default(0),
});

const assignStudentSchema = z.object({
  studentId: z.string().min(1),
  transportRouteId: z.string().nullable(),
});

const listRoutes = async (req, res, next) => {
  try {
    const filter = { tenantId: req.tenantId };
    if (req.user.role === 'DRIVER') {
      filter.driverId = req.user._id;
    }

    const routes = await TransportRoute.find(filter)
      .populate('driverId', 'name email phone')
      .sort({ createdAt: -1 });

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
      driverId: parsed.driverId || undefined,
    });
    return sendSuccess(res, { statusCode: 201, message: 'Transport route created', data: route });
  } catch (err) {
    next(err);
  }
};

const updateRoute = async (req, res, next) => {
  try {
    const parsed = routeSchema.partial().parse(req.body);
    const route = await TransportRoute.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenantId },
      { ...parsed, ...(parsed.driverId === '' ? { $unset: { driverId: 1 } } : {}) },
      { new: true, runValidators: true }
    ).populate('driverId', 'name email phone');

    if (!route) return next(new ApiError(404, 'Route not found'));
    return sendSuccess(res, { message: 'Route updated', data: route });
  } catch (err) {
    next(err);
  }
};

const updateLocation = async (req, res, next) => {
  try {
    const { lat, lng, speed, heading } = locationSchema.parse(req.body);
    const updatedAt = new Date();

    const route = await TransportRoute.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenantId },
      {
        lastLocation: { lat, lng, speed, updatedAt },
      },
      { new: true }
    );

    if (!route) return next(new ApiError(404, 'Route not found'));

    try {
      const io = getIO();
      const gpsPayload = { routeId: route._id.toString(), lat, lng, speed, heading, updatedAt };
      io.to(`tenant:${req.tenantId}:route:${route._id}`).emit('gps:location', gpsPayload);
      io.to(`tenant:${req.tenantId}:role:SCHOOL_ADMIN`).emit('gps:location', gpsPayload);
    } catch (_) {}

    return sendSuccess(res, { message: 'Location updated', data: route });
  } catch (err) {
    next(err);
  }
};

const assignStudentRoute = async (req, res, next) => {
  try {
    const { studentId, transportRouteId } = assignStudentSchema.parse(req.body);
    const student = await Student.findOneAndUpdate(
      { _id: studentId, tenantId: req.tenantId },
      { transportRouteId: transportRouteId || null },
      { new: true }
    );
    if (!student) return next(new ApiError(404, 'Student not found'));
    return sendSuccess(res, { message: 'Student route assignment updated', data: student });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listRoutes,
  createRoute,
  updateRoute,
  updateLocation,
  assignStudentRoute,
};