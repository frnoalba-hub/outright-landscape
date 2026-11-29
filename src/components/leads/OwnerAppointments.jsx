import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import OwnerAppointmentCard from '@/components/leads/OwnerAppointmentCard';
import { activeAppointments } from '@/components/leads/OwnerAttention';

const labels = { upcoming: 'Upcoming', pending: 'Pending', today: 'Today', all: 'All' };

export default function OwnerAppointments({ today, filter, onFilter, active }) {
    const client = useQueryClient();
    const mode = Object.hasOwn(labels, filter) ? filter : 'upcoming';
    const queries = {
        upcoming: { ...activeAppointments, appointment_date: { $gte: today } },
        pending: { status: 'pending' }, today: { ...activeAppointments, appointment_date: today }, all: {},
    };
    const query = useInfiniteQuery({
        queryKey: ['ownerAppointments', mode, today], enabled: active, initialPageParam: undefined,
        queryFn: ({ pageParam }) => base44.entities.Appointment.filter(queries[mode], { sort: mode === 'all' ? '-appointment_date' : 'appointment_date', limit: 25, cursor: pageParam }),
        getNextPageParam: page => page.has_more ? page.next_cursor : undefined,
    });
    const rows = query.data?.pages.flatMap(page => page.items) ?? [];
    const update = () => Promise.all([client.invalidateQueries({ queryKey: ['ownerAppointments'] }), client.invalidateQueries({ queryKey: ['ownerAttention'] }), client.invalidateQueries({ queryKey: ['bookingAvailability'] })]);

    return <section hidden={!active} aria-labelledby="owner-appointments-heading">
        <div className="ownerAppointments space-y-4">
            <div>
                <h2 id="owner-appointments-heading" className="text-xl font-semibold">Appointments</h2>
                <p className="text-sm text-muted-foreground">Times are Pacific. Changing a status doesn’t notify the customer.</p>
            </div>
            <div className="ownerAppointmentFilters flex flex-wrap gap-2" aria-label="Appointment filters">
                {Object.entries(labels).map(([key, label]) => <Button key={key} type="button" variant={mode === key ? 'default' : 'outline'} className="min-h-11" aria-pressed={mode === key} onClick={() => onFilter(key)}>{label}</Button>)}
            </div>
            {query.isPending ? <p role="status" className="animate-in fade-in">Loading appointments…</p> : query.isError && !rows.length ? <p role="alert">Couldn’t load appointments. Use Refresh to try again.</p> : !rows.length ? <p className="text-muted-foreground">No appointments match this filter.</p> : <div className="ownerAppointmentCards grid min-w-0 gap-4 md:grid-cols-2">
                {rows.map(appointment => <OwnerAppointmentCard key={appointment.id} appointment={appointment} onUpdate={update} />)}
            </div>}
            {query.isFetchNextPageError && <p role="alert">Couldn’t load more appointments. Try again below.</p>}
            {query.hasNextPage && <Button type="button" variant="outline" className="min-h-11" onClick={() => query.fetchNextPage()} disabled={query.isFetching}>{query.isFetchingNextPage ? 'Loading more…' : 'Load more appointments'}</Button>}
        </div>
    </section>;
}