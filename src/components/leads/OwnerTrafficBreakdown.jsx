const number = new Intl.NumberFormat('en-US');

export default function OwnerTrafficBreakdown({ title, measure, rows }) {
  return <div className="ownerTrafficBreakdown min-w-0 rounded-lg border bg-card p-4 text-card-foreground">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{measure}</p>
    </div>
    {rows.length ? <dl className="divide-y">
      {rows.map(({ label, count }) => <div key={label} className="flex justify-between gap-3 py-2 text-sm"><dt className="min-w-0 break-all">{label}</dt><dd className="shrink-0 tabular-nums">{number.format(count)}</dd></div>)}
    </dl> : <p className="pt-2 text-sm text-muted-foreground">No breakdown available for this range.</p>}
  </div>;
}