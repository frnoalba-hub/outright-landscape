import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CalendarCheck, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import confetti from 'canvas-confetti';
import BookingCalendar from './BookingCalendar';
import TimeSlotPicker from './TimeSlotPicker';
import ServiceTypeSelect from './ServiceTypeSelect';

export default function BookingForm({ cityName = "your area" }) {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        name: '', phone: '', email: '', city: cityName,
        service_type: '', appointment_date: null, time_slot: '', notes: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const dateKey = formData.appointment_date ? format(formData.appointment_date, 'yyyy-MM-dd') : '';
    const availability = useQuery({
        queryKey: ['bookingAvailability', dateKey],
        queryFn: async () => (await base44.functions.invoke('saveAppointment', { action: 'availability', appointment_date: dateKey })).data.bookedSlots,
        enabled: Boolean(dateKey),
    });

    const handleInputChange = (field, value) =>
        setFormData(prev => ({ ...prev, [field]: value }));

    const handleDateChange = (date) => setFormData(prev => ({ ...prev, appointment_date: date, time_slot: '' }));
    const canProceed = formData.service_type && dateKey && formData.time_slot && availability.isSuccess;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setSubmitError('');

        const appointmentData = {
            name: formData.name,
            phone: formData.phone,
            email: formData.email,
            city: formData.city,
            service_type: formData.service_type,
            appointment_date: format(formData.appointment_date, 'yyyy-MM-dd'),
            time_slot: formData.time_slot,
            notes: formData.notes,
            status: 'pending'
        };

        try {
            await base44.functions.invoke('saveAppointment', appointmentData);
            availability.refetch();
        } catch (err) {
            console.error("Booking error", err);
            setSubmitError("We couldn't book your appointment. Please try again or call us at (626) 343-6028.");
            setIsSubmitting(false);
            return;
        }

        // Analytics and celebration are best-effort and never change the saved state.
        try {
            if (window.dataLayer) {
                window.dataLayer.push({ event: 'appointment_booked', event_category: 'conversion', event_label: cityName, service_type: formData.service_type });
            }
            if (window.gtag) {
                window.gtag('event', 'appointment_booked', { event_category: 'conversion', event_label: cityName, value: 1 });
            }
        } catch (err) {
            console.error("Booking analytics failed", err);
        }

        setIsSubmitted(true);
        try {
            confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        } catch (err) {
            console.error("Booking celebration failed", err);
        }
        setIsSubmitting(false);
    };

    if (isSubmitted) {
        return (
            <div className="bookingSuccess flex flex-col items-center justify-center text-center p-8 sm:p-10 bg-[#2d5a27] rounded-2xl text-white animate-in fade-in duration-500 min-h-[420px]">
                <CalendarCheck className="w-14 h-14 mx-auto mb-4" />
                <h3 className="text-2xl font-bold mb-2">Appointment Booked!</h3>
                <p className="text-white/80 text-sm mb-1">
                    {format(formData.appointment_date, 'EEEE, MMMM d, yyyy')} at {formData.time_slot}
                </p>
                <p className="text-white/60 text-xs mt-2">We'll confirm your appointment shortly via phone{formData.email ? ' or email' : ''}.</p>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="bookingForm bg-[#1a1a1a] rounded-2xl p-5 sm:p-7 space-y-5 min-h-[420px]">
            <div className="bookingSteps flex items-center gap-2 mb-1">
                <div className={`bookingStepDot h-1.5 flex-1 rounded-full transition-colors duration-300 ${step >= 1 ? 'bg-[#c45d2c]' : 'bg-[#333]'}`} />
                <div className={`bookingStepDot h-1.5 flex-1 rounded-full transition-colors duration-300 ${step >= 2 ? 'bg-[#c45d2c]' : 'bg-[#333]'}`} />
            </div>

            {step === 1 && (
                <div className="bookingStep1 space-y-5 animate-in fade-in duration-300">
                    <ServiceTypeSelect selectedService={formData.service_type} onSelectService={(v) => handleInputChange('service_type', v)} />
                    <BookingCalendar selectedDate={formData.appointment_date} onSelectDate={handleDateChange} />
                    {dateKey && (availability.isPending ? <p role="status" className="bookingAvailability text-sm text-white">Checking available times…</p> : availability.isError ? <div className="bookingAvailability space-y-2"><p role="alert" className="text-sm text-white">Could not load available times.</p><Button type="button" variant="outline" className="min-h-11" onClick={() => availability.refetch()}>Retry</Button></div> : <TimeSlotPicker
                        selectedSlot={formData.time_slot}
                        onSelectSlot={(v) => handleInputChange('time_slot', v)}
                        bookedSlots={availability.data}
                    />)}
                    <Button type="button" disabled={!canProceed} onClick={() => setStep(2)}
                        className="bookingNextBtn w-full font-bold text-sm h-12 rounded-xl bg-[#c45d2c] hover:bg-[#a94e25] text-white shadow-lg shadow-[#c45d2c]/20 transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed">
                        Continue →
                    </Button>
                </div>
            )}

            {step === 2 && (
                <div className="bookingStep2 space-y-3 animate-in fade-in duration-300">
                    <div className="bookingSummary bg-[#242424] border border-[#333] rounded-xl p-4 mb-2">
                        <p className="text-xs text-[#8a8478] mb-1 font-semibold uppercase tracking-wide">Your Appointment</p>
                        <p className="text-white text-sm font-medium">
                            {formData.service_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </p>
                        <p className="text-[#b8945a] text-xs mt-0.5">
                            {formData.appointment_date && format(formData.appointment_date, 'EEEE, MMM d, yyyy')} • {formData.time_slot}
                        </p>
                        <button type="button" onClick={() => setStep(1)} className="bookingEditBtn text-[#c45d2c] text-xs mt-2 hover:underline font-medium">Edit ←</button>
                    </div>

                    {submitError && (
                        <div role="alert" className="rounded-lg border border-red-400/40 bg-red-950/40 p-4 text-sm text-red-100">
                            {submitError}{' '}
                            <a href="tel:626-343-6028" className="font-semibold underline underline-offset-2">Call now</a>
                        </div>
                    )}

                    <label htmlFor="booking-name" className="sr-only">Full name</label>
                    <Input id="booking-name" name="name" autoComplete="name" placeholder="Full Name *" required value={formData.name} onChange={(e) => handleInputChange('name', e.target.value)}
                        className="bookingInput bg-[#242424] border-[#333] text-white h-12 rounded-lg px-4 placeholder:text-[#6b6560] focus:ring-2 focus:ring-[#c45d2c] focus:border-[#c45d2c]" />
                    <label htmlFor="booking-phone" className="sr-only">Phone number</label>
                    <Input id="booking-phone" name="phone" autoComplete="tel" placeholder="Phone *" required type="tel" value={formData.phone} onChange={(e) => handleInputChange('phone', e.target.value)}
                        className="bookingInput bg-[#242424] border-[#333] text-white h-12 rounded-lg px-4 placeholder:text-[#6b6560] focus:ring-2 focus:ring-[#c45d2c] focus:border-[#c45d2c]" />
                    <label htmlFor="booking-email" className="sr-only">Email address (optional)</label>
                    <Input id="booking-email" name="email" autoComplete="email" placeholder="Email (optional)" type="email" value={formData.email} onChange={(e) => handleInputChange('email', e.target.value)}
                        className="bookingInput bg-[#242424] border-[#333] text-white h-12 rounded-lg px-4 placeholder:text-[#6b6560] focus:ring-2 focus:ring-[#c45d2c] focus:border-[#c45d2c]" />
                    <label htmlFor="booking-city" className="sr-only">City</label>
                    <Input id="booking-city" name="city" autoComplete="address-level2" placeholder="City" value={formData.city} onChange={(e) => handleInputChange('city', e.target.value)}
                        className="bookingInput bg-[#242424] border-[#333] text-white h-12 rounded-lg px-4 placeholder:text-[#6b6560] focus:ring-2 focus:ring-[#c45d2c] focus:border-[#c45d2c]" />
                    <label htmlFor="booking-notes" className="sr-only">Additional notes (optional)</label>
                    <Textarea id="booking-notes" name="notes" autoComplete="off" placeholder="Additional notes (optional)" value={formData.notes} onChange={(e) => handleInputChange('notes', e.target.value)}
                        className="bookingTextarea bg-[#242424] border-[#333] text-white rounded-lg p-4 h-20 placeholder:text-[#6b6560] focus:ring-2 focus:ring-[#c45d2c] focus:border-[#c45d2c]" />

                    <Button type="submit" size="lg" disabled={isSubmitting}
                        className="bookingSubmitBtn w-full font-bold text-base h-14 rounded-xl bg-[#c45d2c] hover:bg-[#a94e25] text-white shadow-lg shadow-[#c45d2c]/20 hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02]">
                        {isSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Booking...</> : 'Book Appointment'}
                    </Button>
                    <p className="text-xs leading-relaxed text-[#8a8478]">
                        By submitting, you ask us to contact you about this appointment. See our{' '}
                        <a href="/privacy-policy" className="underline underline-offset-2 hover:text-white">Privacy Policy</a>.
                    </p>
                </div>
            )}
        </form>
    );
}