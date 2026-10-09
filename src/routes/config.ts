import { Hono } from "hono"
import { systemConfigSchema } from '../validations'
import { connectDB } from "../db"
import { Config } from "../models"
import { Env } from '../types'
import { authMiddleware } from "../auth"

const config = new Hono<Env>()

config.get('/', async (c) => {
    try {
        const clientId = c.get('clientId')
        await connectDB()
        const document = await Config.findOne({ clientId }).lean()
        if (!document) return c.json({ error: 'Sin objeto de configuración' }, 404)
        return c.json({
            defaultSchedule: document.defaultSchedule,
            systemStatus: document.systemStatus,
            timezone: document.timezone
        })
    } catch (e) {
        return c.json({ error: 'Error en el servidor' }, 500)
    }
})

config.put('/', authMiddleware, async (c) => {
    try {
        await connectDB()
        const clientId = c.get('clientId')
        const rawData = await c.req.json()
        const validatedData = systemConfigSchema.parse(rawData)

        const configurationObject = await Config.findOneAndUpdate(
            { clientId },
            { ...validatedData },
            { new: true, upsert: true, runValidators: true, lean: true }
        );
        return c.json(configurationObject)

    } catch (error: any) {
        if (error.name === 'ZodError') {
            return c.json({ error: 'Error de validación', details: error.errors }, 400);
        }
        return c.json({ error: 'Error al actualizar la configuración' }, 500);
    }
})

export default config