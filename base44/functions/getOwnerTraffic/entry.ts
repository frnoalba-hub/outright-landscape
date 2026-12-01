import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';

export default async function(req: Request): Promise<Response> {
  const headers = { 'Cache-Control': 'private, no-store' };
  const fail = (error, status) => Response.json({ error }, { status, headers });
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(e => ([401, 403].includes(e.status ?? e.response?.status) ? null : Promise.reject(e)));
    if (!user) return fail('Sign in to see website traffic.', 401);
    if (user.role !== 'admin') return fail('Only admins can see website traffic.', 403);

    const { days } = (await req.json().catch(() => null)) ?? {};
    if (![7, 30, 90].includes(days)) return fail('Choose 7, 30, or 90 days.', 400);
    const property = secrets.get('GA4_PROPERTY_ID')?.trim().replace(/^properties\//, '');
    if (!property || !/^\d+$/.test(property)) return fail('The website’s Google Analytics property is not configured.', 503);

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_analytics');
    const dateRanges = [{ startDate: `${days}daysAgo`, endDate: 'yesterday' }];
    const top = (dimension, metric) => ({ dateRanges, dimensions: [{ name: dimension }], metrics: [{ name: metric }], orderBys: [{ metric: { metricName: metric }, desc: true }], limit: '5' });
    const response = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:batchRunReports`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests: [
        { dateRanges, metrics: [{ name: 'activeUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }] },
        top('pagePath', 'screenPageViews'),
        top('sessionDefaultChannelGroup', 'sessions'),
      ] }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      console.warn('Traffic report Google response', response.status);
      if (response.status === 403 || response.status === 404) return fail('Google Analytics could not open the configured property. Check that the connected Google account has access to it.', 502);
      return fail('Google Analytics couldn’t load the report. Try refreshing in a moment.', 502);
    }
    const { reports } = await response.json();
    const [totals, pages, channels] = reports;
    const metrics = totals.rows?.[0]?.metricValues?.map(metric => Number(metric.value)) ?? [0, 0, 0];
    const entries = report => (report.rows ?? []).map(row => ({ label: row.dimensionValues[0].value, count: Number(row.metricValues[0].value) }));
    return Response.json({ users: metrics[0], sessions: metrics[1], views: metrics[2], pages: entries(pages), channels: entries(channels) }, { headers });
  } catch (error) {
    console.error('Traffic report failed', error?.status ?? error?.name);
    return fail('Couldn’t load website traffic. Use Refresh to try again.', 500);
  }
}