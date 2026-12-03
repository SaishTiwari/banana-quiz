import { ArrowRight, Brain, CalendarDays, Swords, Waypoints } from "lucide-react";
import { Link } from "react-router-dom";

const highlights = [
  { icon: Brain, label: "Sharpen your skills" },
  { icon: Waypoints, label: "Progress through Journey" },
  { icon: CalendarDays, label: "Return for Daily Banana" },
  { icon: Swords, label: "Challenge a friend" },
];

function BananaMark() {
  return (
    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-yellow-300 text-[#151515] shadow-sm">
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <path d="M7 8c1 10 5 16 12 16 4 0 7-2 8-5-4 2-7 1-10-2-3-3-4-7-4-11L7 8Z" fill="currentColor" />
        <path d="M7 8 5 6M25 19l2 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export default function AuthPageShell({ children, eyebrow, title, description, footer }) {
  return (
    <main className="min-h-screen bg-[#f7f8fb] px-4 py-6 text-slate-950 sm:px-6 sm:py-10">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-6xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl shadow-slate-200/60 lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative hidden overflow-hidden bg-[#151515] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
          <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full border-[24px] border-yellow-300/10" />
          <div className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full border-[30px] border-white/5" />
          <div className="relative z-10">
            <Link to="/login" className="inline-flex items-center gap-3 text-lg font-black tracking-tight">
              <BananaMark />
              <span>banana<span className="text-yellow-300">quiz</span></span>
            </Link>
            <div className="mt-24 max-w-md">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-yellow-300">Your next round starts here</p>
              <h2 className="mt-5 text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
                Learn, play, and make every answer count.
              </h2>
              <p className="mt-5 max-w-sm text-base leading-7 text-neutral-400">
                A friendly place to solve puzzles, build momentum, and keep your curiosity moving.
              </p>
            </div>
          </div>
          <div className="relative z-10 grid gap-3">
            {highlights.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 text-sm text-neutral-300">
                <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/5 text-yellow-300">
                  <Icon size={16} strokeWidth={1.8} />
                </span>
                {label}
              </div>
            ))}
          </div>
        </aside>

        <section className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16 xl:px-20">
          <div className="mx-auto w-full max-w-md motion-safe:animate-[auth-rise_500ms_ease-out]">
            <div className="flex items-center gap-3 lg:hidden">
              <BananaMark />
              <span className="text-lg font-black tracking-tight">banana<span className="text-yellow-500">quiz</span></span>
            </div>
            <div className="mt-8 lg:mt-0">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-yellow-600">{eyebrow}</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
              <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
            </div>
            {children}
            {footer}
          </div>
        </section>
      </div>
    </main>
  );
}

export function FieldIcon({ children }) {
  return <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">{children}</span>;
}

export function AuthLink({ to, children }) {
  return <Link to={to} className="inline-flex items-center gap-1 font-semibold text-slate-950 underline decoration-yellow-400 decoration-2 underline-offset-4 transition hover:text-yellow-700">{children}<ArrowRight size={14} /></Link>;
}
