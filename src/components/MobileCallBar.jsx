import { Phone } from 'lucide-react';

export default function MobileCallBar() {
  return (
    <div className="mobileCallBar fixed bottom-0 left-0 right-0 z-40 bg-[#1a1a1a]/95 px-4 pt-2 shadow-[0_-4px_12px_rgba(0,0,0,0.25)] backdrop-blur-sm md:hidden" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
      <a
        href="tel:+16263436028"
        data-tracking-location="mobile_sticky_bar"
        aria-label="Call Now, (626) 343-6028"
        className="mobileCallBtn flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#c45d2c] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#a94e25]">
        <Phone className="h-5 w-5" aria-hidden="true" />
        Call Now
      </a>
    </div>
  );
}