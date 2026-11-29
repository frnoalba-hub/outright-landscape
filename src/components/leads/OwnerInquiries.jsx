import { useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import InquiryCard from '@/components/leads/InquiryCard';
import InquiryBatchEmail from '@/components/leads/InquiryBatchEmail';
import OwnerRecordCopies from '@/components/leads/OwnerRecordCopies';
import { newInquiries } from '@/components/leads/OwnerAttention';

const filters = [['all', 'All'], ['new', 'Needs reply'], ['contacted', 'Contacted'], ['scheduled', 'Scheduled'], ['closed', 'Closed'], ['lost', 'Lost']];

export default function OwnerInquiries({ filter, onFilter, active }) {
    const [selection, setSelection] = useState({});
    const [batchBusy, setBatchBusy] = useState(false);
    const queryClient = useQueryClient();
    const selectedFilter = filters.some(([key]) => key === filter) ? filter : 'all';
    const query = useInfiniteQuery({
        queryKey: ['contactInquiries', selectedFilter], enabled: active, initialPageParam: undefined,
        queryFn: ({ pageParam }) => base44.entities.ContactInquiry.filter(selectedFilter === 'all' ? {} : selectedFilter === 'new' ? newInquiries : { status: selectedFilter }, { sort: '-created_date', limit: 25, cursor: pageParam }),
        getNextPageParam: page => page.has_more ? page.next_cursor : undefined,
    });
    const rows = query.data?.pages.flatMap(page => page.items) ?? [];
    const selectedCount = Object.keys(selection).length;
    const toggle = lead => setSelection(current => {
        const next = { ...current };
        if (Object.hasOwn(next, lead.id)) delete next[lead.id];
        else if (Object.keys(next).length < 5) next[lead.id] = lead.name;
        return next;
    });
    const update = () => Promise.all([queryClient.invalidateQueries({ queryKey: ['contactInquiries'] }), queryClient.invalidateQueries({ queryKey: ['ownerAttention', 'New inquiries'] })]);

    return <section hidden={!active} aria-labelledby="owner-inquiries-heading">
        <div className="ownerInquiries space-y-4">
            <h2 id="owner-inquiries-heading" className="text-xl font-semibold">Contact inquiries</h2>
            <div className="leadsFilters flex flex-wrap gap-2" aria-label="Inquiry filters">
                {filters.map(([key, label]) => <Button key={key} type="button" variant={selectedFilter === key ? 'default' : 'outline'} className="leadFilterBtn min-h-11" aria-pressed={selectedFilter === key} onClick={() => onFilter(key)}>{label}</Button>)}
            </div>
            <InquiryBatchEmail selection={selection} onBusyChange={setBatchBusy} />
            {query.isPending ? <p className="animate-in fade-in" role="status">Loading inquiries…</p> : query.isError && !rows.length ? <p role="alert">Couldn’t load inquiries. Use Refresh to try again.</p> : !rows.length ? <p className="text-muted-foreground">No inquiries match this filter.</p> : <div className="leadsCards grid min-w-0 gap-4">
                {rows.map(lead => <InquiryCard key={lead.id} lead={lead} selected={Object.hasOwn(selection, lead.id)} selectionDisabled={batchBusy || (!Object.hasOwn(selection, lead.id) && selectedCount >= 5)} onSelect={toggle} onUpdate={update} />)}
            </div>}
            {query.isFetchNextPageError && <p role="alert">Couldn’t load more inquiries. Try again below.</p>}
            {query.hasNextPage && <Button type="button" variant="outline" className="min-h-11" onClick={() => query.fetchNextPage()} disabled={query.isFetching}>{query.isFetchingNextPage ? 'Loading more…' : 'Load more inquiries'}</Button>}
            <OwnerRecordCopies />
        </div>
    </section>;
}