const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        pickupTime: { type: String, trim: true },
        dropTime: { type: String, trim: true },
        lat: { type: Number },
        lng: { type: Number },
    },
    { _id: false }
);

const transportRouteSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        routeName: { type: String, required: true, trim: true },
        vehicleNumber: { type: String, required: true, trim: true },
        driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        stops: [stopSchema],
        lastLocation: {
            lat: { type: Number },
            lng: { type: Number },
            speed: { type: Number, default: 0 },
            updatedAt: { type: Date },
        },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

transportRouteSchema.index({ tenantId: 1, vehicleNumber: 1 }, { unique: true });

module.exports = mongoose.model('TransportRoute', transportRouteSchema);