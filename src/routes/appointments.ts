import { Hono } from 'hono';
import { connectDB } from '../db';
import { Appointment } from '../models';
import { AppointmentSchema } from '../validations';
import { calculateEndTime, hasOverlap } from '../utils';
import { encryptClientData, decryptAppointment } from '../encryption';
import { authMiddleware, StaffToken } from '../auth';
import { Env } from '../types'

const appointments = new Hono<Env>();

// POST /api/appointments  → crear turno (público)
appointments.post('/', async (c) => {
    try {
        const clientId = c.get('clientId')
        await connectDB();
        const rawData = await c.req.json();
        const validatedData = AppointmentSchema.parse(rawData);

        const { serviceId, staffId, date, startTime, serviceDuration } = validatedData;

        if (!staffId || !serviceId) {
            return c.json({ success: false, message: 'Debe seleccionar barbero y servicio' }, 400);
        }

        const endTime = calculateEndTime(startTime, serviceDuration);
        const { clientName, clientPhone } = encryptClientData(
            validatedData.clientName,
            validatedData.clientPhone
        );

        // Verificar solapamientos
        const existing = await Appointment.find({
            staffId,
            date,
            status: { $nin: ['canceled', 'expired'] },
        }).lean();

        for (const app of existing) {
            const appEnd = app.endTime || calculateEndTime(app.startTime, 45);
            if (hasOverlap(startTime, endTime, app.startTime, appEnd)) {
                return c.json({
                    success: false,
                    message: 'Este horario ya no está disponible con este barbero',
                }, 409);
            }
        }

        const newAppointment = await Appointment.create({
            clientId,
            ...validatedData,
            clientName,
            clientPhone,
            endTime,
            status: 'pending',
        });

        return c.json({ success: true, appointment: newAppointment });
    } catch (error: any) {
        if (error.name === 'ZodError') {
            return c.json({ success: false, error: 'Error de validación', details: error.errors }, 400);
        }
        console.error('Error creando appointment:', error);
        return c.json({ success: false, message: 'Error al procesar la reserva' }, 500);
    }
});

// GET /api/appointments/:id  → ver un turno (público, para el cliente con el QR)
appointments.get('/:id', async (c) => {
    try {
        await connectDB();
        const id = c.req.param('id');
        if (!id) return c.json({ error: 'Falta el id del turno' }, 400);

        const appointment = await Appointment.findById(id).lean();
        if (!appointment) return c.json({ error: 'Turno no encontrado' }, 404);

        return c.json(appointment);
    } catch (error) {
        console.error('Error GET appointment:', error);
        return c.json({ error: 'Error del servidor' }, 500);
    }
});

// PATCH /api/appointments/:id  → cambiar estado (cliente o staff)
// !!! hk cambiar estado cliente es mala idea

appointments.patch('/:id', async (c) => {
    try {
        await connectDB();
        const id = c.req.param('id');
        const { status } = await c.req.json();

        if (!id || !status) {
            return c.json({ error: 'Datos incompletos' }, 400);
        }

        const appointment = await Appointment.findById(id);
        if (!appointment) return c.json({ error: 'Turno no encontrado' }, 404);

        let by = { name: 'Cliente', role: 'cliente', moment: new Date() };
        let isStaff = false;

        // Intentamos ver si hay token de staff
        const authHeader = c.req.header('Authorization');
        if (authHeader?.startsWith('Bearer ')) {
            const token = authHeader.slice(7);
            const { verifyToken } = await import('../auth');
            const staff = await verifyToken(token);
            if (staff) {
                by = { name: staff.name, role: staff.role, moment: new Date() };
                isStaff = true
            }
        }

        await Appointment.findByIdAndUpdate(
            id,
            { status: isStaff ? status : 'canceled', by: status == 'pending' ? false : by },
            { new: true }
        );

        return c.json({ success: true });
    } catch (error: any) {
        console.error('Error PATCH appointment:', error);
        return c.json({ error: 'Error al actualizar' }, 500);
    }
});

// DELETE /api/appointments/:id  → solo staff
appointments.delete('/:id', authMiddleware, async (c) => {
    try {
        await connectDB();
        const id = c.req.param('id');

        const deleted = await Appointment.findByIdAndDelete(id);
        if (!deleted) return c.json({ error: 'Turno no encontrado' }, 404);

        return c.json({ success: true, message: 'Turno eliminado correctamente' });
    } catch (error) {
        console.error('Error DELETE appointment:', error);
        return c.json({ error: 'Error al eliminar' }, 500);
    }
});

export default appointments;