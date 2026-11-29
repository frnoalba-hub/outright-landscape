import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import OwnerAttention from '@/components/leads/OwnerAttention';
import OwnerInquiries from '@/components/leads/OwnerInquiries';
import OwnerAppointments from '@/components/leads/OwnerAppointments';

const pacificDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' });

export default function Leads() {
    const [params, setParams] = useSearchParams();
    const [refreshing, setRefreshing] = useState(false);
    const client = useQueryClient();
    const today = pacificDate.format(new Date());
    const appointments = params.get('view') === 'appointments';
    const setFilter = (key, value) => setParams(previous => {
        const next = new URLSearchParams(previous);
        next.set(key, value);
        return next;
    }, { preventScrollReset: true });

    async function refresh() {
        setRefreshing(true);
        try {
            await Promise.all(['contactInquiries', 'ownerAppointments', 'ownerAttention'].map(key => client.invalidateQueries({ queryKey: [key] })));
        } finally {
            setRefreshing(false);
        }
    }

    return <div className="ownerHub min-h-screen bg-muted/40 px-4 pb-12 pt-28 sm:px-6 sm:pt-32">
        <div className="ownerHubContainer mx-auto max-w-5xl space-y-6">
            <header className="ownerHubHeader flex flex-wrap items-start justify-between gap-3">
                <div><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Owner Hub</h1><p className="mt-1 text-sm text-muted-foreground">Outright Landscape inquiries and appointments</p></div>
                <Button type="button" variant="outline" className="ownerHubRefresh min-h-11" onClick={refresh} disabled={refreshing}><RefreshCw className={refreshing ? 'animate-spin motion-reduce:animate-none' : ''} aria-hidden="true" />{refreshing ? 'Refreshing…' : 'Refresh'}</Button>
            </header>
            <OwnerAttention today={today} />
            <nav className="ownerHubViews flex flex-wrap gap-2 border-b pb-3" aria-label="Owner Hub sections">
                <Button type="button" variant={appointments ? 'outline' : 'default'} className="min-h-11" aria-pressed={!appointments} onClick={() => setFilter('view', 'inquiries')}>Inquiries</Button>
                <Button type="button" variant={appointments ? 'default' : 'outline'} className="min-h-11" aria-pressed={appointments} onClick={() => setFilter('view', 'appointments')}>Appointments</Button>
            </nav>
            <OwnerInquiries active={!appointments} filter={params.get('inquiries')} onFilter={value => setFilter('inquiries', value)} />
            <OwnerAppointments active={appointments} today={today} filter={params.get('appointments')} onFilter={value => setFilter('appointments', value)} />
        </div>
    </div>;
}