
import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ApiError } from "../services/api";
import { getCurrentUser } from "../services/authService";

function ProtectedRoute() {
    const location = useLocation();
    const [status, setStatus] = useState("loading");
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;

        getCurrentUser()
            .then(() => {
                if (active) setStatus("authenticated");
            })
            .catch((requestError) => {
                if (!active) return;
                if (requestError instanceof ApiError && requestError.status === 401) {
                    setStatus("unauthenticated");
                    return;
                }

                setError(requestError.message || "Unable to verify your session.");
                setStatus("error");
            });

        return () => {
            active = false;
        };
    }, [attempt]);

    if (status === "loading") {
        return (
            <main className="mx-auto max-w-xl px-4 py-16 text-center" aria-live="polite">
                <p className="text-sm font-medium text-slate-600">Checking your session...</p>
            </main>
        );
    }

    if (status === "error") {
        return (
            <main className="mx-auto max-w-xl px-4 py-16 text-center">
                <p className="text-lg font-semibold text-slate-950">We couldn&apos;t verify your session</p>
                <p className="mt-2 text-sm text-slate-600" role="alert">{error}</p>
                <button
                    type="button"
                    onClick={() => {
                        setError("");
                        setStatus("loading");
                        setAttempt((value) => value + 1);
                    }}
                    className="mt-6 rounded-lg bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                    Try again
                </button>
            </main>
        );
    }

    if (status === "unauthenticated") {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
