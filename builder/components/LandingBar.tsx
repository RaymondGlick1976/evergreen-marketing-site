"use client";
import { useEffect, useState } from "react";
import { Phone } from "lucide-react";

/** Phones only: Call and Get a Quote stay in reach at the bottom of the screen whenever the form is out of view. */
export function LandingBar({ phone, label }: { phone: string; label: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const form = document.getElementById("quote");
    if (!form || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting), { threshold: 0.05 });
    io.observe(form);
    return () => io.disconnect();
  }, []);
  if (!show) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-[auto_1fr] gap-3 border-t border-border bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-foreground shadow-[0_-4px_16px_rgb(0_0_0/0.12)] md:hidden">
      <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className="flex h-12 items-center gap-2 rounded-md border-2 border-foreground px-4 font-bold">
        <Phone className="h-4 w-4" /> Call
      </a>
      <a href="#quote" className="flex h-12 items-center justify-center rounded-md bg-primary px-4 font-bold text-primary-foreground">
        {label}
      </a>
    </div>
  );
}
