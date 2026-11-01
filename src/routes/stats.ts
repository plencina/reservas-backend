import { Hono } from "hono"
//import { systemConfigSchema } from '../validations'
import { connectDB } from "../db"
import { Appointment, Service, Staff, Config } from "../models"
import { Env } from '../types'
import { authMiddleware } from "../auth"

// opcional error

const stats = new Hono<Env>()

stats.get('/appointments', async (c) => {
    try {
        const clientId = c.get('clientId')
        await connectDB()
        const documents = await Appointment.find({ clientId }).lean()
        if (!documents) return c.json({ error: 'Sin objeto de configuración' }, 404)
        return c.json(documents)
    } catch (e) {
        console.log(e)
        return c.json({ error: 'Error en el servidor' }, 500)
    }
})

stats.get('/services', async (c) => {
    try {
        const clientId = c.get('clientId')
        await connectDB()
        const documents = await Service.find({ clientId }).lean()
        return c.json(documents)
    } catch (e) {
        console.log(e)
        return c.json({ error: 'Error en el servidor' }, 500)
    }
})

export default stats