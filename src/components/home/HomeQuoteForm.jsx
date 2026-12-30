import { useState } from 'react';
import { CheckCircle, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const inputClass = 'quickQuoteInput bg-[#242424] border-[#333] text-white rounded-lg px-4 placeholder:text-[#6b6560] focus:ring-2 focus:ring-[#c45d2c] focus:border-[#c45d2c]';

export default function HomeQuoteForm() {
    const [form, setForm] = useState({ name: '', phone: '', message: '' });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [error, setError] = useState('');

    const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError('');
        try {
            await base44.functions.invoke('saveContactInquiry', { ...form, preferred_contact: 'phone' });
        } catch (err) {
            console.error('Quick quote submission failed', err);
            setError("We couldn't send your request. Please try again or call us at (626) 343-6028.");
            setIsSubmitting(false);
            return;
        }
        try {
            if (window.dataLayer) {
                window.dataLayer.push({ event: 'service_inquiry_form_submit', event_category: 'conversion', event_label: 'home_quick_quote' });
                window.dataLayer.push({ event: 'free_quote_request', event_category: 'lead_generation', event_label: 'home_quick_quote' });
            }
            if (window.gtag) window.gtag('event', 'generate_lead', { event_category: 'conversion', value: 1 });
        } catch (err) {
            console.error('Quick quote analytics failed', err);
        }
        setIsSubmitted(true);
        setIsSubmitting(false);
    };

    return (
        <section id="quick-quote" className="quickQuoteSection bg-[#1a1a1a] py-10 sm:py-12" aria-labelledby="quick-quote-heading">
            <div className="max-w-3xl mx-auto px-5 sm:px-8">
                <h2 id="quick-quote-heading" className="quickQuoteTitle text-2xl sm:text-3xl font-bold text-white tracking-tight mb-5">Request a Free Quote</h2>
                {isSubmitted ? (
                    <div role="status" className="quickQuoteSuccess flex flex-col items-center text-center p-8 bg-[#2d5a27] rounded-2xl text-white animate-in fade-in">
                        <CheckCircle className="w-12 h-12 mb-3" aria-hidden="true" />
                        <h3 className="text-xl font-bold mb-1">Thank You, {form.name}!</h3>
                        <p className="text-white/80 text-sm">Your quote request has been received. We'll reach out to you shortly at {form.phone}.</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="quickQuoteForm space-y-3">
                        {error && (
                            <div role="alert" className="rounded-lg border border-red-400/40 bg-red-950/40 p-4 text-sm text-red-100">
                                {error}{' '}<a href="tel:626-343-6028" className="font-semibold underline underline-offset-2">Call now</a>
                            </div>
                        )}
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <label htmlFor="quick-quote-name" className="sr-only">Name</label>
                                <Input id="quick-quote-name" name="name" type="text" autoComplete="name" placeholder="Name" required maxLength={150}
                                    value={form.name} onChange={(e) => setField('name', e.target.value)} className={`${inputClass} h-12`} />
                            </div>
                            <div>
                                <label htmlFor="quick-quote-phone" className="sr-only">Phone</label>
                                <Input id="quick-quote-phone" name="phone" type="tel" autoComplete="tel" placeholder="Phone" required minLength={7} maxLength={50}
                                    value={form.phone} onChange={(e) => setField('phone', e.target.value)} className={`${inputClass} h-12`} />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="quick-quote-message" className="sr-only">What do you need?</label>
                            <Textarea id="quick-quote-message" name="message" placeholder="What do you need?" required maxLength={8000}
                                value={form.message} onChange={(e) => setField('message', e.target.value)} className={`${inputClass} h-24 p-4`} />
                        </div>
                        <Button type="submit" size="lg" disabled={isSubmitting}
                            className="quickQuoteSubmit w-full min-h-12 font-bold text-base rounded-xl bg-[#c45d2c] hover:bg-[#a94e25] text-white">
                            {isSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />Sending...</> : 'Get My Quote'}
                        </Button>
                    </form>
                )}
            </div>
        </section>
    );
}