import { useMemo, useRef, useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, UserRound, LoaderCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AuthPageShell, { AuthLink, FieldIcon } from "../components/AuthPageShell";
import { ApiError, refreshCsrfToken } from "../services/api";
import { getCurrentUser, loginUser, registerUser } from "../services/authService";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submissionInProgress = useRef(false);
  const strength = useMemo(() => [form.password.length >= 8, form.password.length >= 12, form.password.length >= 16].filter(Boolean).length, [form.password]);
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    if (submissionInProgress.current) return;
    setError("");
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError("Complete the required fields to create your player profile.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (form.password.length < 8) {
      setError("Your password needs at least 8 characters.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Your passwords do not match.");
      return;
    }

    submissionInProgress.current = true;
    setLoading(true);
    try {
      const email = form.email.trim();
      await registerUser(form.name.trim(), email, form.password);
      // AI-assisted update: reuse the Spring session when present; otherwise use the existing login API.
      let currentUser = null;
      try {
        currentUser = await getCurrentUser();
      } catch {
        currentUser = null;
      }

      try {
        if (currentUser?.email?.toLowerCase() === email.toLowerCase()) {
          await refreshCsrfToken();
        } else {
          await loginUser(email, form.password);
        }
      } catch {
        navigate("/login", {
          replace: true,
          state: { registered: true, autoLoginFailed: true, email },
        });
        return;
      }
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "We couldn't create your account. Please try again.");
    } finally {
      submissionInProgress.current = false;
      setLoading(false);
    }
  }

  return (
    <AuthPageShell
      eyebrow="Make your first move"
      title="Start your Banana Adventure"
      description="Create your player profile and turn quick math puzzles into a daily habit."
      footer={(
        <p className="mt-8 text-center text-sm text-slate-500">
          Already playing? <AuthLink to="/login">Sign in</AuthLink>
        </p>
      )}
    >
      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block text-sm font-semibold text-slate-700" htmlFor="register-name">
          Player name
          <span className="relative mt-2 block">
            <FieldIcon><UserRound size={18} /></FieldIcon>
            <input id="register-name" className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-yellow-400 focus:ring-4 focus:ring-yellow-100" placeholder="What should we call you?" value={form.name} onChange={update("name")} autoComplete="name" required />
          </span>
        </label>
        <label className="block text-sm font-semibold text-slate-700" htmlFor="register-email">
          Email address
          <span className="relative mt-2 block">
            <FieldIcon><Mail size={18} /></FieldIcon>
            <input id="register-email" className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-yellow-400 focus:ring-4 focus:ring-yellow-100" type="email" placeholder="you@example.com" value={form.email} onChange={update("email")} autoComplete="email" required />
          </span>
        </label>
        <label className="block text-sm font-semibold text-slate-700" htmlFor="register-password">
          Password
          <span className="relative mt-2 block">
            <FieldIcon><LockKeyhole size={18} /></FieldIcon>
            <input id="register-password" className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-12 text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-yellow-400 focus:ring-4 focus:ring-yellow-100" type={show ? "text" : "password"} placeholder="At least 8 characters" value={form.password} onChange={update("password")} autoComplete="new-password" minLength={8} required />
            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" onClick={() => setShow((value) => !value)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </span>
          <span className="mt-2 flex gap-1" aria-label={`Password length indicator: ${strength} of 3 levels`}>{[0, 1, 2].map((item) => <span key={item} className={`h-1.5 flex-1 rounded-full ${item < strength ? "bg-yellow-400" : "bg-slate-100"}`} />)}</span>
          <span className="mt-1 block text-xs font-normal text-slate-500">At least 8 characters are required; longer passwords are stronger.</span>
        </label>
        <label className="block text-sm font-semibold text-slate-700" htmlFor="register-confirm">
          Confirm password
          <span className="relative mt-2 block">
            <FieldIcon><LockKeyhole size={18} /></FieldIcon>
            <input id="register-confirm" className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-yellow-400 focus:ring-4 focus:ring-yellow-100" type={show ? "text" : "password"} placeholder="Repeat your password" value={form.confirm} onChange={update("confirm")} autoComplete="new-password" required />
          </span>
        </label>
        {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{error}</p>}
        <button type="submit" disabled={loading} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 px-4 py-3.5 text-sm font-semibold text-[#151515] transition hover:-translate-y-0.5 hover:bg-yellow-300 focus-visible:ring-4 focus-visible:ring-yellow-200 disabled:cursor-not-allowed disabled:opacity-60">
          {loading && <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />}
          {loading ? "Creating your profile..." : "Start playing"}
        </button>
      </form>
    </AuthPageShell>
  );
}
