import { Hono } from 'hono';
import bcrypt from 'bcryptjs';
import { connectDB } from '../db';
import { Staff, Appointment } from '../models';
import { authMiddleware } from '../auth';
import { calculateEndTime, getDayName, hasOverlap, sortAppointments, getTimestampFromAppointment } from '../utils';
import { decryptAppointment } from '../encryption';
import { type Appointment as InterfaceAppointment } from '../types'

const staff = new Hono();

staff.get('/availability', async (c) => {
    try {
        await connectDB();
        const date = c.req.query('date');
        const durationStr = c.req.query('duration');
        const serviceId = c.req.query('serviceId');

        if (!date || !serviceId || !durationStr) {
            return c.json({ error: 'Faltan parámetros' }, 400);
        }

        const duration = parseInt(durationStr);

        const [employees, existingAppointments] = await Promise.all([
            Staff.find({ role: 'empleado' }).populate('servicesProvided').lean(),
            Appointment.find({ date, status: { $ne: 'canceled' } }).lean(),
        ]);

        const availableStaff = [];

        for (const s of employees) {
            const canDoService = s.servicesProvided?.some((svc: any) => svc._id.toString() === serviceId);
            if (!canDoService) continue;

            const theoreticalSlots = getStaffAvailableSlots(s, date, duration);
            if (theoreticalSlots.length === 0) continue;

            const staffAppointments = existingAppointments.filter(
                (a) => a.staffId.toString() === s._id.toString()
            );

            const realSlots = theoreticalSlots.filter((slot) => {
                const slotEnd = calculateEndTime(slot, duration);
                return !staffAppointments.some((app) => {
                    const appEnd = app.endTime || calculateEndTime(app.startTime, 45);
                    return hasOverlap(slot, slotEnd, app.startTime, appEnd);
                });
            });

            if (realSlots.length > 0) {
                availableStaff.push({
                    _id: s._id,
                    name: s.name,
                    availableSlots: realSlots.sort(),
                    role: s.role,
                });
            }
        }

        return c.json(availableStaff);
    } catch (error) {
        console.error('Availability error:', error);
        return c.json({ error: 'Error interno' }, 500);
    }
});

// Helpers (los mismos que tenías)
function getStaffAvailableSlots(staff: any, date: string, duration: number): string[] {
    const dayName = getDayName(date);
    const daySchedule = staff.defaultSchedule?.get?.(dayName) || staff.defaultSchedule?.[dayName];
    if (!daySchedule) return [];

    const slots: string[] = [];
    if (daySchedule.startMorning && daySchedule.endMorning) {
        slots.push(...generateSlotsInRange(daySchedule.startMorning, daySchedule.endMorning, duration));
    }
    if (daySchedule.startAfternoon && daySchedule.endAfternoon) {
        slots.push(...generateSlotsInRange(daySchedule.startAfternoon, daySchedule.endAfternoon, duration));
    }
    return slots;
}

function generateSlotsInRange(start: string, end: string, duration: number): string[] {
    const slots: string[] = [];
    let current = start;
    while (current < end) {
        const slotEnd = calculateEndTime(current, duration);
        if (slotEnd <= end) slots.push(current);
        current = slotEnd;
    }
    return slots;
}

// ========== Rutas protegidas ==========
staff.use('*', authMiddleware);

// GET /api/staff
staff.get('/', async (c) => {
    try {
        await connectDB();
        const list = await Staff.find().select('-password').populate('servicesProvided').lean();
        return c.json(list);
    } catch (error) {
        return c.json({ error: 'Error al obtener staff' }, 500);
    }
});

// POST /api/staff
staff.post('/', async (c) => {
    try {
        await connectDB();
        const { username, password, name, role, servicesProvided } = await c.req.json();

        if (!username || !password || !name) {
            return c.json({ message: 'Faltan datos' }, 400);
        }

        const existing = await Staff.findOne({ username });
        if (existing) return c.json({ message: 'El usuario ya existe' }, 400);

        const hashedPassword = await bcrypt.hash(password, 10);

        const newStaff = await Staff.create({
            username,
            password: hashedPassword,
            name,
            role: role || 'empleado',
            servicesProvided: servicesProvided || [],
            defaultSchedule: {
                monday: { startMorning: '08:00', endMorning: '13:00', startAfternoon: '17:00', endAfternoon: '21:00' },
                tuesday: { startMorning: '08:00', endMorning: '13:00', startAfternoon: '17:00', endAfternoon: '21:00' },
                wednesday: { startMorning: '08:00', endMorning: '13:00', startAfternoon: '17:00', endAfternoon: '21:00' },
                thursday: { startMorning: '08:00', endMorning: '13:00', startAfternoon: '17:00', endAfternoon: '21:00' },
                friday: { startMorning: '08:00', endMorning: '13:00', startAfternoon: '17:00', endAfternoon: '21:00' },
                saturday: { startMorning: '08:00', endMorning: '13:00', startAfternoon: '', endAfternoon: '' },
                sunday: { startMorning: '', endMorning: '', startAfternoon: '', endAfternoon: '' },
            },
        });

        return c.json({
            success: true,
            staff: {
                _id: newStaff._id,
                name: newStaff.name,
                username: newStaff.username,
                role: newStaff.role,
            },
        });
    } catch (error) {
        console.error(error);
        return c.json({ message: 'Error al crear staff' }, 500);
    }
});

// PUT /api/staff/:id
staff.put('/:id', async (c) => {
    try {
        const currentStaff = c.get('staff');
        await connectDB();
        const id = c.req.param('id');
        const { username, password, name, role, servicesProvided } = await c.req.json();

        if (currentStaff.id !== id && currentStaff.role !== 'admin') {
            return c.json({ message: 'No autorizado' }, 403);
        }

        const updateData: any = { username, name, role };
        if (password) updateData.password = await bcrypt.hash(password, 10);
        if (servicesProvided !== undefined) updateData.servicesProvided = servicesProvided;

        const updated = await Staff.findByIdAndUpdate(id, updateData, { new: true })
            .select('-password')
            .populate('servicesProvided');

        if (!updated) return c.json({ message: 'Staff no encontrado' }, 404);

        return c.json({ success: true, staff: updated });
    } catch (error) {
        return c.json({ message: 'Error al actualizar' }, 500);
    }
});

// DELETE /api/staff/:id
staff.delete('/:id', async (c) => {
    try {
        await connectDB();
        const id = c.req.param('id');
        const deleted = await Staff.findByIdAndDelete(id);
        if (!deleted) return c.json({ message: 'Staff no encontrado' }, 404);
        return c.json({ success: true });
    } catch (error) {
        return c.json({ message: 'Error al eliminar' }, 500);
    }
});

// GET /api/staff/:id/schedule
staff.get('/:id/schedule', async (c) => {
    try {
        const currentStaff = c.get('staff');
        const id = c.req.param('id');

        if (currentStaff.id !== id && currentStaff.role !== 'admin') {
            return c.json({ error: 'No autorizado' }, 403);
        }

        await connectDB();
        const staffMember = await Staff.findById(id).select('defaultSchedule');
        return c.json(staffMember || {});
    } catch (error) {
        return c.json({ error: 'Error al obtener horario' }, 500);
    }
});

// PUT /api/staff/:id/schedule
staff.put('/:id/schedule', async (c) => {
    try {
        const currentStaff = c.get('staff');
        const id = c.req.param('id');
        const { defaultSchedule } = await c.req.json();

        if (currentStaff.id !== id && currentStaff.role !== 'admin') {
            return c.json({ error: 'No autorizado' }, 403);
        }

        await connectDB();
        const updated = await Staff.findByIdAndUpdate(id, { defaultSchedule }, { new: true });
        return c.json({ success: true, schedule: updated?.defaultSchedule });
    } catch (error) {
        return c.json({ error: 'Error al actualizar horario' }, 500);
    }
});

// GET /api/staff/appointments  (lista paginada para el panel)
staff.get('/appointments', async (c) => {
    try {
        await connectDB();
        const requestNumber = Number(c.req.query('requestNumber') || 0);

        const getDocuments = async () => {
            let updated = false
            const documents: InterfaceAppointment[] = await Appointment.find()
                .sort({ createdAt: -1 })
                .skip(requestNumber * 10)
                .limit(10)
                .lean();
            for (let document of documents) {
                if (getTimestampFromAppointment(document) <= Date.now()) {
                    updated = true
                    await Appointment.findByIdAndUpdate(document._id, { status: 'expired' })
                }
            }
            if (updated) {
                return getDocuments()
            } else {
                return documents
            }
        }

        const documents = await getDocuments()
        const inOrder = sortAppointments(documents)

        if (documents.length < 1) {
            return c.json({ error: 'No hay más documentos' }, 404);
        }

        const readable = inOrder.map(decryptAppointment);
        return c.json(readable);
    } catch (error) {
        console.error(error);
        return c.json({ error: 'Error en el servidor' }, 500);
    }
});

export default staff;