import { Hono } from 'hono';
import bcrypt from 'bcryptjs';
import { connectDB } from '../db';
import { Staff } from '../models';
import { createToken } from '../auth';
import { Env } from '../types'

const auth = new Hono<Env>();

auth.post('/login', async (c) => {
    try {
        await connectDB();
        const clientId = c.get('clientId')
        const { username, password } = await c.req.json();

        if (!username || !password) {
            return c.json({ success: false, message: 'Usuario y contraseña son requeridos' }, 400);
        }

        const staff = await Staff.findOne({ username, clientId }).select('+password');
        if (!staff) {
            return c.json({ success: false, message: 'Usuario o contraseña incorrectos' }, 401);
        }

        const isValid = await bcrypt.compare(password, staff.password);
        if (!isValid) {
            return c.json({ success: false, message: 'Usuario o contraseña incorrectos' }, 401);
        }

        const token = await createToken({
            id: staff._id.toString(),
            username: staff.username,
            name: staff.name,
            role: staff.role,
        });

        return c.json({
            success: true,
            token,
            staff: {
                id: staff._id,
                name: staff.name,
                username: staff.username,
                role: staff.role,
            },
        });
    } catch (error) {
        console.error('Login error:', error);
        return c.json({ success: false, message: 'Error interno del servidor' }, 500);
    }
});

auth.post('/logout', (c) => {
    // Con solo Bearer el logout es del lado del cliente (borrar el token)
    return c.json({ success: true });
});

export default auth;