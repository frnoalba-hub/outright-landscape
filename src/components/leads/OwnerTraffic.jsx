import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import OwnerTrafficBreakdown from '@/components/leads/OwnerTrafficBreakdown';

const ranges = [7, 30, 90];
const metrics = [['users', 'Active users'], ['sessions', 'Sessions'], ['views', 'Page views']];
const number = new Intl.NumberFormat('en-US');

export default function OwnerTraffic({ active, filter, onFilter }) {
  const days = ranges.find(range => String(range) === filter) ?? 30;
  const query = useQuery({
    queryKey: ['ownerTraffic', days], enabled: active, staleTime: 60_000, retry: false,
    queryFn: async () => (await base44.functions.invoke('getOwnerTraffic', { days })).data,
  });
  const { data } = query;
  return <section hidden={!active} aria-labelledby="owner-traffic-heading">
    <div className="ownerTraffic space-y-4">
      <div>
        <h2 id="owner-traffic-heading" className="text-xl font-semibold">Website traffic</h2>
        <p className="text-sm text-muted-foreground">Google Analytics · {days} days through yesterday in the property’s time zone. Recent data may take time to appear.</p>
      </div>
      <div className="ownerTrafficRanges flex flex-wrap gap-2" role="group" aria-label="Traffic date range">
        {ranges.map(range => <Button key={range} type="button" variant={days === range ? 'default' : 'outline'} className="min-h-11" aria-pressed={days === range} onClick={() => onFilter(String(range))}>Last {range} days</Button>)}
      </div>
      {query.isPending ? <p role="status" className="animate-in fade-in motion-reduce:animate-none">Loading website traffic…</p> : <>
        {query.isError && <p role="alert" className="text-sm text-destructive">{query.error?.response?.data?.error || 'Couldn’t load website traffic. Use Refresh to try again.'}{data && ' Showing the last loaded report.'}</p>}
        {data && <>
          <dl className="ownerTrafficMetrics grid gap-3 sm:grid-cols-3">
            {metrics.map(([key, label]) => <div key={key} className="rounded-lg border bg-card p-4 text-card-foreground"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{number.format(data[key])}</dd></div>)}
          </dl>
          {!data.sessions && !data.views && !data.users ? <p className="text-sm text-muted-foreground">Google Analytics reported no traffic for this range.</p> : <div className="ownerTrafficBreakdowns grid min-w-0 gap-4 md:grid-cols-2">
            <OwnerTrafficBreakdown title="Top pages" measure="Page views" rows={data.pages} />
            <OwnerTrafficBreakdown title="Traffic channels" measure="Sessions" rows={data.channels} />
          </div>}
        </>}
      </>}
    </div>
  </section>;
}