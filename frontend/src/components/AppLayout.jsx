import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LogOut, UserCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiError, SESSION_EXPIRED_EVENT } from "../services/api";
import { getCurrentUser, logoutUser } from "../services/authService";

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [layoutError, setLayoutError] = useState("");

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) return;
        setLayoutError(error.message || "Unable to load your account details.");
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    const handleExpiredSession = () => {
      navigate("/login", { replace: true, state: { from: location } });
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpiredSession);
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpiredSession);
    };
  }, [location, navigate]);

  async function signOut() {
    setLayoutError("");
    try {
      await logoutUser();
      navigate("/login", { replace: true });
    } catch (error) {
      setLayoutError(error.message || "Unable to sign out.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 py-2 sm:px-6 lg:px-8">
          <Link to="/dashboard" className="flex items-center gap-3 font-black tracking-tight text-slate-950">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-yellow-300 text-xl shadow-sm">B</span>
            <span>banana<span className="text-yellow-500">quiz</span></span>
          </Link>
          <nav aria-label="Primary navigation" className="order-3 flex w-full gap-1 overflow-x-auto py-2 sm:order-none sm:w-auto sm:py-0">
            {[
              { label: "Dashboard", to: "/dashboard", end: true },
              { label: "Classic", to: "/quiz" },
              { label: "Journey", to: "/journey" },
              { label: "Daily", to: "/daily" },
              { label: "Battle", to: "/battle" },
            ].map(({ label, to, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-500 ${
                    isActive
                      ? "bg-yellow-100 text-slate-950"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/profile" className="flex items-center gap-2 rounded-xl px-2 py-1 text-right hover:bg-slate-100" aria-label="Open profile">
              <span className="hidden text-xs font-black text-slate-700 sm:block">{user?.name || "Player"}</span>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-yellow-300 text-slate-950"><UserCircle size={20} /></span>
            </Link>
            <button type="button" onClick={signOut} className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-500" aria-label="Sign out" title="Sign out"><LogOut size={20} /></button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {layoutError && (
          <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {layoutError}
          </p>
        )}
        <Outlet />
      </main>
    </div>
  );
}
