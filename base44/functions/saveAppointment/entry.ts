import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const services = ['sprinkler_repair', 'sprinkler_installation', 'drip_irrigation', 'landscape_design', 'hardscaping', 'turf_installation', 'general_consultation'];
const timeSlots = ['9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM'];
const text = (value) => typeof value === 'string' ? value.trim() : '';

export default async function(req: Request): Promise<Response> {
    if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
    const body = await req.json().catch(() => null);
    const date = text(body?.appointment_date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return Response.json({ error: 'Invalid appointment date' }, { status: 400 });
    const parsedDate = new Date(`${date}T00:00:00Z`);
    if (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) return Response.json({ error: 'Invalid appointment date' }, { status: 400 });

    try {
        const appointments = createClientFromRequest(req).asServiceRole.entities.Appointment;
        if (body.action === 'availability') {
            const { rows } = await appointments.aggregate({ query: { appointment_date: date, status: { $in: ['pending', 'confirmed'] } }, groupBy: 'time_slot' });
            return Response.json({ bookedSlots: rows.map(row => row.time_slot).filter(slot => timeSlots.includes(slot)) });
        }
        if (body.action !== undefined && body.action !== 'book') return Response.json({ error: 'Unknown action' }, { status: 400 });
        const name = text(body.name), phone = text(body.phone), email = text(body.email), city = text(body.city), notes = text(body.notes);
        if (!name || name.length > 150 || !phone || phone.length > 40 || city.length > 120 || notes.length > 5000 || email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || !services.includes(body.service_type) || !timeSlots.includes(body.time_slot)) {
            return Response.json({ error: 'Invalid appointment details' }, { status: 400 });
        }
        const record = await appointments.create({ name, phone, ...(email ? { email } : {}), city, notes, service_type: body.service_type, appointment_date: date, time_slot: body.time_slot, status: 'pending' });
        return Response.json({ success: true, id: record.id });
    } catch {
        return Response.json({ error: 'Appointment service is unavailable' }, { status: 500 });
    }
}