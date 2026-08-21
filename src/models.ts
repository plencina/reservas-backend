import mongoose from 'mongoose';

const ServiceSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        description: String,
        price: { type: Number, required: true, min: 0 },
        duration: { type: Number, required: true, min: 15, max: 240 },
    },
    { timestamps: true }
);

const StaffSchema = new mongoose.Schema(
    {
        username: { type: String, required: true, unique: true, trim: true },
        password: { type: String, required: true, select: false },
        name: { type: String, required: true, trim: true },
        role: { type: String, enum: ['admin', 'empleado'], default: 'empleado' },
        servicesProvided: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Service',
            },
        ],
        defaultSchedule: {
            type: Map,
            of: {
                startMorning: String,
                endMorning: String,
                startAfternoon: String,
                endAfternoon: String,
            },
        },
    },
    { timestamps: true }
);

const AppointmentSchema = new mongoose.Schema(
    {
        serviceId: String,
        serviceName: String,
        staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
        staffName: { type: String, required: true },
        date: String,
        startTime: String,
        endTime: String,
        clientName: { type: String, required: true },
        clientPhone: { type: String, required: true },
        status: {
            type: String,
            enum: ['pending', 'confirmed', 'canceled', 'paid', 'expired'],
            default: 'pending',
        },
        by: {
            name: String,
            role: String,
            moment: Date,
        },
    },
    { timestamps: true }
);

// Índices
AppointmentSchema.index({ staffId: 1, date: 1, status: 1 });
AppointmentSchema.index({ date: 1 });
AppointmentSchema.index({ status: 1 });
//StaffSchema.index({ username: 1 });

export const Service = mongoose.models.Service || mongoose.model('Service', ServiceSchema);
export const Staff = mongoose.models.Staff || mongoose.model('Staff', StaffSchema);
export const Appointment =
    mongoose.models.Appointment || mongoose.model('Appointment', AppointmentSchema);