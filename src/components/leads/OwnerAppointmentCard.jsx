import { useId, useState } from 'react';
import { Mail, Phone } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';

const statuses = ['pending', 'confirmed', 'completed', 'cancelled'];
const formatDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

export default function OwnerAppointmentCard({ appointment, onUpdate }) {
    const id = useId();
    const [draft, setDraft] = useState(null);
    const [saving, setSaving] = useState(false);
    const status = appointment.status || 'pending';
    const value = draft ?? status;
    const day = appointment.appointment_date;
    async function save(event) {
        event.preventDefault();
        setSaving(true);
        try {
            await base44.entities.Appointment.update(appointment.id, { status: value });
            await onUpdate();
            setDraft(null);
            toast({ title: 'Appointment status saved' });
        } catch {
            toast({ title: 'Couldn’t save the appointment status', variant: 'destructive' });
        } finally {
            setSaving(false);
        }
    }
    return <article className="ownerAppointmentCard min-w-0 space-y-3 rounded-xl border bg-card p-4 shadow-sm [overflow-wrap:anywhere]" aria-labelledby={`${id}-name`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 id={`${id}-name`} className="text-lg font-semibold">{appointment.name}</h3>
            <span className="rounded-full bg-muted px-3 py-1 text-sm font-medium capitalize">{status}</span>
        </div>
        <p className="text-sm"><time dateTime={day}>{formatDate.format(new Date(`${day}T00:00:00Z`))}</time> at {appointment.time_slot} Pacific</p>
        <p className="text-sm capitalize text-muted-foreground">{[appointment.service_type?.replaceAll('_', ' '), appointment.city].filter(Boolean).join(' · ')}</p>
        {appointment.notes && <p className="whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm"><strong>Notes: </strong>{appointment.notes}</p>}
        <div className="ownerAppointmentActions flex flex-wrap gap-2">
            {appointment.phone && <Button asChild variant="outline" className="min-h-11"><a href={`tel:${appointment.phone}`}><Phone aria-hidden="true" />Call</a></Button>}
            {appointment.email && <Button asChild variant="outline" className="min-h-11"><a href={`mailto:${appointment.email}`}><Mail aria-hidden="true" />Email</a></Button>}
        </div>
        <form onSubmit={save} aria-busy={saving} className="ownerAppointmentStatus flex flex-wrap items-end gap-2 border-t pt-3">
            <label htmlFor={id} className="grid gap-1 text-sm font-medium">Update status<select id={id} value={value} disabled={saving} onChange={event => setDraft(event.target.value)} className="min-h-11 rounded-md border bg-background px-3 capitalize">{statuses.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
            <Button type="submit" className="min-h-11" disabled={saving || value === status}>{saving ? 'Saving…' : 'Save status'}</Button>
        </form>
    </article>;
}