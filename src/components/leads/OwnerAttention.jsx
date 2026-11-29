import { useQueries } from '@tanstack/react-query';
import { CalendarDays, Clock, MessageSquare } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';

export const activeAppointments = { status: { $in: ['pending', 'confirmed'] } };
export const newInquiries = { $or: [{ status: 'new' }, { status: { $exists: false } }] };

export default function OwnerAttention({ today }) {
    const [params] = useSearchParams();
    const target = (view, filter) => `?${new URLSearchParams({ ...Object.fromEntries(params), view, [view]: filter })}`;
    const cards = [
        { label: 'New inquiries', to: target('inquiries', 'new'), Icon: MessageSquare, entity: base44.entities.ContactInquiry, filter: newInquiries },
        { label: 'Pending appointments', to: target('appointments', 'pending'), Icon: Clock, entity: base44.entities.Appointment, filter: { status: 'pending' } },
        { label: 'Today’s appointments', to: target('appointments', 'today'), Icon: CalendarDays, entity: base44.entities.Appointment, filter: { ...activeAppointments, appointment_date: today } },
    ];
    const counts = useQueries({ queries: cards.map(({ label, entity, filter }) => ({ queryKey: ['ownerAttention', label, filter], queryFn: () => entity.count(filter) })) });
    return <section className="ownerAttention space-y-3" aria-labelledby="owner-attention-heading">
        <h2 id="owner-attention-heading" className="text-lg font-semibold">Needs attention</h2>
        <div className="ownerAttentionGrid grid gap-3 sm:grid-cols-3">
            {cards.map(({ label, to, Icon }, index) => <Link key={label} to={to} className="ownerAttentionCard group flex min-h-16 min-w-0 items-center gap-3 rounded-xl border bg-card p-4 shadow-sm hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring sm:flex-wrap">
                <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-sm font-medium group-hover:underline">{label}</span>
                <span className="shrink-0 text-2xl font-semibold tabular-nums" aria-label={counts[index].isError ? 'Count unavailable' : counts[index].isPending ? 'Loading count' : undefined}>{counts[index].data ?? '—'}</span>
            </Link>)}
        </div>
    </section>;
}