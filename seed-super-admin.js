require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Tenant = require('./models/Tenant.model');
const User = require('./models/User.model');

const run = async () => {
    await connectDB();

    let hqTenant = await Tenant.findOne({ code: 'HQ001' });
    if (!hqTenant) {
        hqTenant = await Tenant.create({
            name: 'Platform HQ',
            code: 'HQ001',
            email: 'hq@schoolerp.local',
            plan: 'enterprise',
        });
    }

    const email = 'superadmin@schoolerp.local';
    const existing = await User.findOne({ tenantId: hqTenant._id, email });
    if (!existing) {
        await User.create({
            tenantId: hqTenant._id,
            name: 'Super Admin',
            email,
            password: 'SuperAdmin@123',
            role: 'SUPER_ADMIN',
        });
        console.log('✅ Created SUPER_ADMIN:', email);
    } else {
        console.log('ℹ️ SUPER_ADMIN already exists:', email);
    }

    await mongoose.disconnect();
};

run().catch((err) => {
    console.error(err);
    process.exit(1);
});