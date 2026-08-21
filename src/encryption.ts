import Cryptr from 'cryptr';
import { env } from './env';

const cryptr = new Cryptr(env.ENCRYPTION_SECRET);

export function encrypt(text: string): string {
    if (!text?.trim()) return '';
    return cryptr.encrypt(text.trim());
}

export function decrypt(encryptedText: string): string {
    if (!encryptedText) return '';
    try {
        return cryptr.decrypt(encryptedText);
    } catch (error) {
        console.error('Decryption failed:', error);
        return '[Dato no disponible]';
    }
}

export function encryptClientData(clientName: string, clientPhone: string) {
    return {
        clientName: encrypt(clientName),
        clientPhone: encrypt(clientPhone),
    };
}

export function decryptAppointment(appointment: any) {
    return {
        ...appointment,
        clientName: decrypt(appointment.clientName),
        clientPhone: decrypt(appointment.clientPhone),
    };
}