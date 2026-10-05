import { SignJWT, jwtVerify } from 'jose';
import { Context, Next } from 'hono';
import { env } from './env';

const secretKey = new TextEncoder().encode(env.JWT_SECRET);


// hk esto se automatiza en el primer connectDB
// agregar default servicios, usuarios, turnos

export function firstAdmin({ username, password }: { username: string, password: string }) {
    if (username === env.ADMINUSER && password === env.ADMINPASSWORD) return {
        username,
        password,

    }
    return false
}

export interface StaffToken {
    id: string;
    username: string;
    name: string;
    role: 'admin' | 'empleado';
}

export async function createToken(payload: StaffToken): Promise<string> {
    return new SignJWT({ ...payload })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('8h')
        .sign(secretKey);
}

export async function verifyToken(token: string): Promise<StaffToken | null> {
    try {
        const { payload } = await jwtVerify(token, secretKey);
        return {
            id: payload.id as string,
            username: payload.username as string,
            name: payload.name as string,
            role: payload.role as 'admin' | 'empleado',
        };
    } catch {
        return null;
    }
}

// Middleware de autenticación (solo Bearer)
export async function authMiddleware(c: Context, next: Next) {
    const authHeader = c.req.header('Authorization');

    if (!authHeader?.startsWith('Bearer ')) {
        return c.json({ error: 'No autorizado' }, 401);
    }

    const token = authHeader.slice(7);
    const staff = await verifyToken(token);

    if (!staff) {
        return c.json({ error: 'Token inválido o expirado' }, 401);
    }

    c.set('staff', staff);
    await next();
}