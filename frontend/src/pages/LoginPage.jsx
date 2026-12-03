import { useRef, useState } from "react";
import { Eye, EyeOff, Mail, LockKeyhole, LoaderCircle } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthPageShell, { AuthLink, FieldIcon } from "../components/AuthPageShell";
import { ApiError } from "../services/api";
import { loginUser } from "../services/authService";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  // AI-assisted update: manual sign-in receives only the email; the password is re-entered here.
  const [form, setForm] = useState({
    email: location.state?.email || "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submissionInProgress = useRef(false);
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    if (submissionInProgress.current) return;
    setError("");
    if (!form.email.trim() || !form.password) {
      setError("Enter your email and password to continue.");
      return;
    }

    submissionInProgress.current = true;
    setLoading(true);
    try {
      await loginUser(form.email.trim(), form.password);
      const returnTo = location.state?.from?.pathname;
      const destination =
        typeof returnTo === "string" &&
        returnTo.startsWith("/") &&
        !returnTo.startsWith("//")
          ? returnTo
          : "/dashboard";
      navigate(destination, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && (err.status === 400 || err.status === 401)) {
        setError("That email and password don't match. Please try again.");
      } else if (err instanceof ApiError) {
        setError(err.status >= 500 ? "The quiz server couldn't complete your sign-in. Please try again." : err.message);
      } else {
        setError("Unable to sign in. Please try again.");
      }
    } finally {
      submissionInProgress.current = false;
      setLoading(false);
    }
  }

  return (
    <AuthPageShell
      eyebrow="Welcome back, champion"
      title="Ready for another round?"
      description="Sign in to pick up your progress and keep your quiz streak moving."
      footer={(
        <p className="mt-8 text-center text-sm text-slate-500">
          New to Banana Quiz? <AuthLink to="/register">Create an account</AuthLink>
        </p>
      )}
    >
      {location.state?.autoLoginFailed ? (
        <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900" role="alert">
          Your account was created, but automatic sign-in didn&apos;t work. Please sign in manually.
        </p>
      ) : location.state?.registered ? (
        <p className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700" role="status">
          Account created. Sign in to start playing.
        </p>
      ) : null}
      <form onSubmit={submit} className="mt-8 space-y-5">
        <label className="block text-sm font-semibold text-slate-700" htmlFor="login-email">
          Email address
          <span className="relative mt-2 block">
            <FieldIcon><Mail size={18} /></FieldIcon>
            <input id="login-email" className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-yellow-400 focus:ring-4 focus:ring-yellow-100" type="email" placeholder="you@example.com" value={form.email} onChange={update("email")} autoComplete="email" required />
          </span>
        </label>
        <label className="block text-sm font-semibold text-slate-700" htmlFor="login-password">
          Password
          <span className="relative mt-2 block">
            <FieldIcon><LockKeyhole size={18} /></FieldIcon>
            <input id="login-password" className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-12 text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-yellow-400 focus:ring-4 focus:ring-yellow-100" type={showPassword ? "text" : "password"} placeholder="Enter your password" value={form.password} onChange={update("password")} autoComplete="current-password" required />
            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </span>
        </label>
        {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{error}</p>}
        <button type="submit" disabled={loading} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#151515] px-4 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:ring-4 focus-visible:ring-yellow-200 disabled:cursor-not-allowed disabled:opacity-60">
          {loading && <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />}
          {loading ? "Signing you in..." : "Continue to Banana Quiz"}
        </button>
      </form>
    </AuthPageShell>
  );
}
