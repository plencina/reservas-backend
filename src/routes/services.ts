import { Hono } from 'hono';
import { connectDB } from '../db';
import { Service } from '../models';
import { ServiceSchema } from '../validations';
import { authMiddleware } from '../auth';
import { Env } from '../types'

const services = new Hono<Env>();

// GET /api/services  → público
services.get('/', async (c) => {
    try {
        const clientId = c.get('clientId')
        await connectDB();
        const list = await Service.find({ clientId }).lean();
        return c.json(list);
    } catch (error) {
        console.error('Error GET services:', error);
        return c.json({ error: 'Error al obtener servicios' }, 500);
    }
});

// POST /api/services  → solo admin
services.post('/', authMiddleware, async (c) => {
    try {
        const clientId = c.get('clientId');
        const staff = c.get('staff');
        if (staff.role !== 'admin') {
            return c.json({ error: 'Solo administradores pueden crear servicios' }, 403);
        }

        await connectDB();
        const data = await c.req.json();
        const validatedData = ServiceSchema.parse(data);
        const newService = await Service.create({ ...validatedData, clientId });
        return c.json(newService, 201);

    } catch (error: any) {
        if (error.name === 'ZodError') {
            return c.json({ error: 'Error de validación', details: error.errors }, 400);
        }
        return c.json({ error: 'Error al crear servicio' }, 500);
    }
});

// PUT /api/services/:id
services.put('/:id', authMiddleware, async (c) => {
    try {
        await connectDB();
        const id = c.req.param('id');
        const data = await c.req.json();
        const validatedData = ServiceSchema.parse(data);

        const updated = await Service.findByIdAndUpdate(id, validatedData, { new: true });
        if (!updated) return c.json({ error: 'Servicio no encontrado' }, 404);

        return c.json(updated);
    } catch (error: any) {
        if (error.name === 'ZodError') {
            return c.json({ error: 'Error de validación', details: error.errors }, 400);
        }
        return c.json({ error: 'Error al actualizar' }, 500);
    }
});

// DELETE /api/services/:id
services.delete('/:id', authMiddleware, async (c) => {
    try {
        await connectDB();
        const id = c.req.param('id');
        const deleted = await Service.findByIdAndDelete(id);
        if (!deleted) return c.json({ error: 'Servicio no encontrado' }, 404);
        return c.json({ success: true });
    } catch (error) {
        return c.json({ error: 'Error al eliminar' }, 500);
    }
});

export default services;