const mongoose = require('mongoose');

const inventoryItemSchema = new mongoose.Schema(
    {
        tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
        itemCode: { type: String, required: true, uppercase: true, trim: true },
        name: { type: String, required: true, trim: true },
        category: { type: String, default: 'General', trim: true }, // e.g. "IT", "Lab", "Sports", "Stationery"
        quantity: { type: Number, required: true, min: 0, default: 0 },
        unit: { type: String, default: 'pcs', trim: true },
        minThreshold: { type: Number, default: 5, min: 0 },
        location: { type: String, trim: true },
    },
    { timestamps: true }
);

inventoryItemSchema.index({ tenantId: 1, itemCode: 1 }, { unique: true });

module.exports = mongoose.model('InventoryItem', inventoryItemSchema);