import { useEffect, useState } from "react";
import {
  CalendarDays,
  Flame,
  Gamepad2,
  Swords,
  Trophy,
  Waypoints,
} from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";
import { getCurrentUser } from "../services/authService";

const gameModes = [
  {
    title: "Banana Journey",
    description: "Work your way through challenges and unlock the next stage.",
    action: "Continue journey",
    to: "/journey",
    icon: Waypoints,
  },
  {
    title: "Daily Banana",
    description: "Five questions. One new challenge every day.",
    action: "Play today",
    to: "/daily",
    icon: CalendarDays,
  },
  {
    title: "Banana Battle",
    description: "Go head-to-head with a friend.",
    action: "Enter battle",
    to: "/battle",
    icon: Swords,
  },
];

function ModeCard({ mode }) {
  const Icon = mode.icon;

  return (
    <Link
      to={mode.to}
      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-yellow-400 hover:shadow-md focus-visible:border-yellow-400"
    >
      <div className="flex items-start justify-between">
        <span className="grid h-12 w-12 place-items-center rounded-xl border border-yellow-100 bg-yellow-50 text-yellow-700">
          <Icon size={22} strokeWidth={1.8} />
        </span>
      </div>
      <div>
        <h3 className="text-xl font-semibold tracking-tight text-slate-950">{mode.title}</h3>
        <p className="mt-3 max-w-xs text-sm leading-6 text-slate-600">{mode.description}</p>
        <span className="mt-6 inline-flex rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-900 transition group-hover:bg-yellow-100">
          {mode.action}
        </span>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [daily, setDaily] = useState(null);
  const [dashboardError, setDashboardError] = useState("");

  useEffect(() => {
    let active = true;

    Promise.allSettled([getCurrentUser(), apiRequest("/daily/today")]).then(
      ([userResult, dailyResult]) => {
        if (!active) return;
        if (userResult.status === "fulfilled") {
          setUser(userResult.value);
        }
        if (dailyResult.status === "fulfilled") {
          setDaily(dailyResult.value);
        }

        const failures = [userResult, dailyResult].filter(
          (result) => result.status === "rejected",
        );
        if (failures.length > 0) {
          const failureMessages = failures
            .map((failure) => failure.reason?.message)
            .filter(Boolean);
          setDashboardError(
            failureMessages.join(" ") ||
              "Your account or Daily Banana information is unavailable.",
          );
        }
      },
    );

    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Player";
  const hasProgress = Boolean(user || daily);

  return (
    <div className="-mx-4 -my-8 bg-white px-4 py-8 text-slate-950 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {dashboardError && (
          <p role="alert" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Some dashboard information could not be loaded. {dashboardError}
          </p>
        )}
        <section className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-8 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 text-base text-slate-600">Ready for another round?</p>
          </div>
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-yellow-500 hover:text-slate-950 sm:self-auto"
          >
            View profile
          </Link>
        </section>

        <section className={`mt-8 grid gap-5 ${hasProgress ? "lg:grid-cols-[1.35fr_0.65fr]" : "lg:grid-cols-1"}`}>
          <Link
            to="/quiz"
            className="group relative flex min-h-64 overflow-hidden rounded-2xl border border-yellow-300 bg-yellow-300 p-7 text-[#151515] transition duration-200 hover:-translate-y-0.5 hover:bg-yellow-200 sm:p-8"
          >
            <div className="relative z-10 flex max-w-lg flex-col justify-between">
              <div>
                <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">Classic Quiz</h2>
                <p className="mt-3 max-w-md text-base leading-7 text-slate-800">
                  Quick questions. See how many you can get right.
                </p>
              </div>
              <span className="mt-8 inline-flex w-fit items-center gap-2 rounded-lg bg-[#151515] px-5 py-3 text-sm font-semibold text-white transition group-hover:gap-3">
                Play Classic
              </span>
            </div>
            <div className="absolute bottom-7 right-8 grid h-20 w-20 place-items-center rounded-2xl border-2 border-[#151515]/15 text-[#151515]/35">
              <Gamepad2 size={38} strokeWidth={1.5} />
            </div>
          </Link>

          {hasProgress && (
            <div className="flex min-h-64 flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-7">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">Player overview</p>
                <Trophy size={19} className="text-yellow-700" strokeWidth={1.8} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                {user?.journeyLevel !== undefined && (
                  <div>
                    <p className="text-xs text-slate-500">Level</p>
                    <p className="mt-1 text-2xl font-semibold">{user.journeyLevel}</p>
                  </div>
                )}
                {user?.totalXp !== undefined && (
                  <div>
                    <p className="text-xs text-slate-500">Total XP</p>
                    <p className="mt-1 text-2xl font-semibold">{user.totalXp}</p>
                  </div>
                )}
                {daily?.currentStreak !== undefined && (
                  <div>
                    <p className="text-xs text-slate-500">Streak</p>
                    <p className="mt-1 flex items-center gap-1 text-2xl font-semibold">
                      <Flame size={18} className="text-yellow-700" />
                      {daily.currentStreak}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="mt-10">
          <div className="mb-4">
            <h2 className="text-xl font-semibold tracking-tight">Game modes</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {gameModes.map((mode) => (
              <ModeCard key={mode.title} mode={mode} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
