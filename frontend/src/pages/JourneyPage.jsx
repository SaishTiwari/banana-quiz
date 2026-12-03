import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  Trophy,
  XCircle,
  Play,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ApiError, apiRequest } from "../services/api";
import { getCurrentUser } from "../services/authService";

// AI-assisted update; preview values mirror current server config, while gameplay remains server-authoritative.
const JOURNEY_LEVEL_TIME_LIMITS = [30, 45, 60, 60, 60, 75, 90, 105, 120, 120];

export default function JourneyPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [session, setSession] = useState(null);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState(0);
  const [gameStatus, setGameStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [xpEarned, setXpEarned] = useState(0);
  const [completedLevel, setCompletedLevel] = useState(null);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [correctFeedback, setCorrectFeedback] = useState(false);
  const [previewLevel, setPreviewLevel] = useState(null);
  const advanceTimer = useRef(null);
  const startingInProgress = useRef(false);
  const submissionInProgress = useRef(false);
  const currentLevelRef = useRef(null);
  const selectedLevelButtonRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const profile = await getCurrentUser();
        if (active) setUser(profile);
      } catch (err) {
        if (active) setError(err.message || "Unable to load profile.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProfile();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!session || gameStatus !== "playing") return undefined;

    function updateTimer() {
      const remaining = Math.max(
        0,
        Math.ceil((new Date(session.expiresAt).getTime() - Date.now()) / 1000),
      );
      setTimeLeft(remaining);
      if (remaining === 0) {
        setGameStatus("failed");
        setMessage("Time is up. Try the level again.");
      }
    }

    updateTimer();
    const timer = setInterval(updateTimer, 250);
    return () => clearInterval(timer);
  }, [session, gameStatus]);

  useEffect(
    () => () => {
      if (advanceTimer.current) {
        clearTimeout(advanceTimer.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (!correctFeedback) {
      return undefined;
    }

    advanceTimer.current = setTimeout(() => {
      setCurrentQuestionIndex((previous) => previous + 1);
      setAnswer("");
      setCorrectFeedback(false);
      setMessage("");
    }, 750);

    return () => clearTimeout(advanceTimer.current);
  }, [correctFeedback]);

  async function refreshProfile() {
    setUser(await getCurrentUser());
  }

  async function startJourney() {
    if (startingInProgress.current || starting || submitting) return;
    const startingNextLevel = gameStatus === "completed";
    startingInProgress.current = true;
    setStarting(true);
    setSession(null);
    setCurrentQuestionIndex(0);
    setAnswer("");
    setTimeLeft(0);
    setMessage("");
    setXpEarned(0);
    setCompletedLevel(null);
    setCorrectFeedback(false);
    setGameStatus("idle");

    try {
      if (startingNextLevel) {
        await refreshProfile();
      }
      const newSession = await apiRequest("/journey/start", {
        method: "POST",
      });
      setSession(newSession);
      setGameStatus("playing");
    } catch (err) {
      setGameStatus("idle");
      setMessage(err.message || "Unable to start Journey.");
    } finally {
      startingInProgress.current = false;
      setStarting(false);
    }
  }

  function openLevelPreview(level) {
    if (level !== user?.journeyLevel || starting || submitting) return;
    setPreviewLevel(level);
  }

  function closeLevelPreview() {
    setPreviewLevel(null);
    window.setTimeout(() => selectedLevelButtonRef.current?.focus(), 0);
  }

  function beginPreviewedLevel() {
    if (starting) return;
    setPreviewLevel(null);
    void startJourney();
  }

  async function submitAnswer(event) {
    event.preventDefault();
    if (
      !session ||
      gameStatus !== "playing" ||
      submissionInProgress.current ||
      submitting ||
      answer.trim() === ""
    )
      return;
    const numericAnswer = Number(answer);
    if (!Number.isInteger(numericAnswer)) {
      setMessage("Please enter a valid whole number.");
      return;
    }

    const question = session.questions[currentQuestionIndex];
    if (!question) {
      setGameStatus("failed");
      setMessage("This Journey session has no available question. Try again.");
      return;
    }

    submissionInProgress.current = true;
    setSubmitting(true);
    setMessage("");

    try {
      const result = await apiRequest("/journey/answer", {
        method: "POST",
        body: JSON.stringify({
          sessionId: session.sessionId,
          questionId: question.questionId,
          answer: numericAnswer,
        }),
      });

      if (!result.correct) {
        setGameStatus("failed");
        setMessage("Incorrect answer. Try the level again.");
        return;
      }
      setCelebrationKey((previous) => previous + 1);
      if (result.completed) {
        setCompletedLevel(session.level);
        setXpEarned(result.xpEarned);
        setGameStatus("completed");
        setMessage("Level completed!");
        try {
          await refreshProfile();
        } catch {
          setMessage(
            "Level completed. Refresh the page to update your profile.",
          );
        }
        return;
      }
      setCorrectFeedback(true);
      setMessage("Correct!");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setGameStatus("failed");
        setMessage("Journey session expired or is no longer valid.");
      } else {
        setMessage(err.message || "Unable to submit your answer.");
      }
    } finally {
      submissionInProgress.current = false;
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState label="Loading Journey" />;
  if (error) return <ErrorState message={error} />;

  const currentQuestion = session?.questions[currentQuestionIndex];
  const totalQuestions = session?.questions.length || 0;
  const progress = totalQuestions
    ? ((currentQuestionIndex + 1) / totalQuestions) * 100
    : 0;
  const timerWarning = timeLeft <= 10;
  const isFinalLevel = (user?.journeyLevel || session?.level) >= 10;

  return (
    <main className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-500 transition hover:text-slate-950"
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>
        <div className="flex items-center gap-2 text-sm">
          <span className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-600">
            Level{" "}
            <strong className="ml-1 text-slate-950">
              {session?.level || user?.journeyLevel}
            </strong>
          </span>
          {user?.totalXp !== undefined && (
            <span className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-600">
              XP <strong className="ml-1 text-slate-950">{user.totalXp}</strong>
            </span>
          )}
        </div>
      </div>
      <header className="mb-5 flex flex-col gap-2 sm:mb-6">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">
          Banana Journey
        </h1>
        <p className="text-base text-slate-500">
          One level at a time. How far can you go?
        </p>
      </header>

      {session && gameStatus === "playing" ? (
        <section className="mt-7">
          <div className="flex items-center justify-between text-sm font-medium text-slate-500">
            <span>
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </span>
            <span
              className={`flex items-center gap-2 font-semibold ${timerWarning ? "text-red-600" : "text-slate-700"}`}
            >
              <Clock3 size={17} /> {formatCountdown(timeLeft)}
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-yellow-400 transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div
            className={`relative mt-7 rounded-2xl border bg-white p-5 shadow-sm transition sm:p-8 ${correctFeedback ? "border-emerald-300 bg-emerald-50/30 motion-safe:animate-pulse" : "border-slate-200"}`}
          >
            {celebrationKey > 0 && <ConfettiBurst key={celebrationKey} />}
            <div className="flex min-h-64 items-center justify-center rounded-xl bg-slate-50 p-4 sm:min-h-80">
              <img
                src={currentQuestion?.question}
                alt={`Banana question ${currentQuestionIndex + 1}`}
                className="max-h-80 max-w-full object-contain"
              />
            </div>
            <form onSubmit={submitAnswer} className="mx-auto mt-7 max-w-xl">
              <label
                htmlFor="journey-answer"
                className="text-sm font-semibold text-slate-700"
              >
                Your answer
              </label>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <input
                  id="journey-answer"
                  type="number"
                  step="1"
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  disabled={submitting || correctFeedback || timeLeft === 0}
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg font-semibold outline-none transition focus:border-yellow-400"
                  placeholder="Enter a whole number"
                  required
                />
                <button
                  type="submit"
                  disabled={
                    submitting || correctFeedback || answer.trim() === ""
                  }
                  className="rounded-xl bg-[#151515] px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Checking..." : "Submit Answer"}
                </button>
              </div>
            </form>
          </div>
        </section>
      ) : (
        <JourneyMap
          status={gameStatus}
          message={message}
          xpEarned={xpEarned}
          completedLevel={completedLevel}
          user={user}
          starting={starting}
          submitting={submitting}
          isFinalLevel={isFinalLevel}
          onStart={startJourney}
          onSelectLevel={openLevelPreview}
          currentLevelRef={currentLevelRef}
          selectedLevelButtonRef={selectedLevelButtonRef}
        />
      )}
      {message && gameStatus === "playing" && (
        <Feedback message={message} positive={message.startsWith("Correct")} />
      )}
      {previewLevel && (
        <JourneyLevelPreview
          level={previewLevel}
          totalQuestions={previewLevel}
          timeLimitSeconds={JOURNEY_LEVEL_TIME_LIMITS[previewLevel - 1]}
          starting={starting}
          onClose={closeLevelPreview}
          onStart={beginPreviewedLevel}
        />
      )}
    </main>
  );
}

function JourneyMap({
  status,
  message,
  xpEarned,
  completedLevel,
  user,
  starting,
  submitting,
  isFinalLevel,
  onStart,
  onSelectLevel,
  currentLevelRef,
  selectedLevelButtonRef,
}) {
  const completed = status === "completed";
  const failed = status === "failed";
  const currentLevel = user?.journeyLevel || 1;
  const levels = Array.from({ length: 10 }, (_, index) => index + 1);
  const completedPathLength = Math.max(0, ((currentLevel - 1) / 9) * 1000);

  useEffect(() => {
    if (!currentLevelRef.current) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    currentLevelRef.current.scrollIntoView({
      block: "center",
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [currentLevel, currentLevelRef]);

  return (
    <section className="mt-8">
      {(completed || failed) && (
        <div
          className={`relative mb-7 flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${completed ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"}`}
        >
          {completed && <ConfettiBurst />}
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg ${completed ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}
            >
              {completed ? <Trophy size={18} /> : <XCircle size={18} />}
            </span>
            <div>
              <h2
                className={`font-semibold ${completed ? "text-emerald-900" : "text-red-900"}`}
              >
                {completed
                  ? `Level ${completedLevel} complete`
                  : "Journey failed"}
              </h2>
              <p
                className={`mt-1 text-sm ${completed ? "text-emerald-800" : "text-red-800"}`}
              >
                {completed
                  ? `You earned ${xpEarned} XP${user?.totalXp !== undefined ? ` · ${user.totalXp} XP total` : ""}.`
                  : message || "Try the level again to unlock the next stage."}
              </p>
            </div>
          </div>
          {completed && isFinalLevel ? (
            <span className="text-sm font-semibold text-emerald-800">
              Journey complete
            </span>
          ) : (
            <button
              type="button"
              onClick={onStart}
              disabled={starting || submitting}
              className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${completed ? "bg-yellow-300 text-slate-950 hover:bg-yellow-200" : "bg-[#151515] text-white hover:bg-slate-800"}`}
            >
              {starting
                ? "Loading..."
                : completed
                  ? "Next Level →"
                  : "Try Again"}
            </button>
          )}
        </div>
      )}
      <div className="relative mx-auto w-full max-w-2xl px-2 sm:px-6">
        <div className="relative mx-auto h-[980px] w-full max-w-[440px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 440 980"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              pathLength="1000"
              d="M220 70 C 90 140, 90 190, 220 260 S 350 380, 220 450 S 90 570, 220 640 S 350 760, 220 830 S 120 900, 220 930"
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              pathLength="1000"
              d="M220 70 C 90 140, 90 190, 220 260 S 350 380, 220 450 S 90 570, 220 640 S 350 760, 220 830 S 120 900, 220 930"
              fill="none"
              stroke="#facc15"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${completedPathLength} 1000`}
            />
          </svg>
          {levels.map((level) => {
            const state =
              level < currentLevel
                ? "completed"
                : level === currentLevel
                  ? "current"
                  : "locked";
            const position = levelPositions[level - 1];
            return (
              <div
                key={level}
                ref={state === "current" ? currentLevelRef : undefined}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${position.x}%`, top: position.y }}
              >
                <button
                  ref={state === "current" ? selectedLevelButtonRef : undefined}
                  type="button"
                  onClick={
                    state === "current" ? () => onSelectLevel(level) : undefined
                  }
                  disabled={state !== "current" || starting || submitting}
                  aria-label={`${state === "current" ? "Preview" : state === "completed" ? "Completed" : "Locked"} level ${level}`}
                  className={`group grid h-16 w-16 place-items-center rounded-full border-4 text-lg font-semibold shadow-md transition sm:h-20 sm:w-20 ${state === "completed" ? "border-emerald-500 bg-emerald-500 text-white" : state === "current" ? "border-yellow-500 bg-yellow-300 text-slate-950 ring-8 ring-yellow-100 motion-safe:animate-pulse hover:scale-105" : "border-slate-300 bg-slate-200 text-slate-500"}`}
                >
                  {state === "completed" ? (
                    <Check size={25} />
                  ) : state === "locked" ? (
                    <LockKeyhole size={21} />
                  ) : (
                    level
                  )}
                </button>
                <p
                  className={`mt-2 text-center text-xs font-semibold ${state === "current" ? "text-slate-950" : "text-slate-500"}`}
                >
                  {state === "current" ? "Play level" : `Level ${level}`}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function JourneyLevelPreview({
  level,
  totalQuestions,
  timeLimitSeconds,
  starting,
  onClose,
  onStart,
}) {
  const dialogRef = useRef(null);
  const startButtonRef = useRef(null);

  useEffect(() => {
    startButtonRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !starting) {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        "button:not([disabled])",
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, starting]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm motion-safe:animate-[auth-rise_220ms_ease-out]"
      onMouseDown={(event) =>
        event.target === event.currentTarget && !starting && onClose()
      }
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="journey-preview-title"
        className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={starting}
          aria-label="Close level preview"
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
        >
          <X size={19} />
        </button>
        <div className="flex items-center gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-yellow-300 text-3xl font-black text-slate-950 shadow-sm">
            {level}
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-yellow-700">
              Banana Journey
            </p>
            <h2
              id="journey-preview-title"
              className="mt-1 text-2xl font-semibold tracking-tight text-slate-950"
            >
              Level {level} Challenge
            </h2>
          </div>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Questions
            </p>
            <p className="mt-1 text-xl font-semibold text-slate-950">
              {totalQuestions}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Clock3 size={14} aria-hidden="true" />
              Time limit
            </p>
            <p className="mt-1 text-xl font-semibold text-slate-950">
              {formatTimeLimit(timeLimitSeconds)}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-6 text-slate-500">
          The countdown starts when you select Start Level.
        </p>
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={starting}
            className="rounded-xl px-5 py-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
          >
            Not Yet
          </button>
          <button
            ref={startButtonRef}
            type="button"
            onClick={onStart}
            disabled={starting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-yellow-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Play size={16} fill="currentColor" />{" "}
            {starting ? "Starting..." : "Start Level"}
          </button>
        </div>
      </section>
    </div>
  );
}

function formatTimeLimit(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes === 0) return `${seconds} seconds`;
  if (remainingSeconds === 0) {
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  }

  return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ${remainingSeconds} seconds`;
}

function formatCountdown(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

const levelPositions = [
  { x: 50, y: "8%" },
  { x: 27, y: "18%" },
  { x: 50, y: "28%" },
  { x: 73, y: "38%" },
  { x: 50, y: "48%" },
  { x: 27, y: "58%" },
  { x: 50, y: "68%" },
  { x: 73, y: "78%" },
  { x: 50, y: "88%" },
  { x: 32, y: "95%" },
];

function ConfettiBurst() {
  const pieces = Array.from({ length: 14 }, (_, index) => index);
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-24 overflow-hidden motion-reduce:hidden"
      aria-hidden="true"
    >
      {pieces.map((piece) => (
        <span
          key={piece}
          className="absolute left-1/2 top-1 h-2 w-1.5 rounded-sm bg-yellow-300 motion-safe:animate-[confetti_1.2s_ease-out_forwards]"
          style={{
            transform: `rotate(${piece * 29}deg) translateY(-${12 + (piece % 4) * 5}px)`,
            animationDelay: `${(piece % 5) * 35}ms`,
          }}
        />
      ))}
    </div>
  );
}

function Feedback({ message, positive }) {
  return (
    <div
      role="status"
      className={`mt-4 flex items-center justify-center gap-2 text-sm font-medium ${positive ? "text-emerald-700" : "text-red-700"}`}
    >
      {positive ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
      {message}
    </div>
  );
}

function LoadingState({ label }) {
  return (
    <main className="mx-auto max-w-5xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm font-medium text-slate-500">
        {label}...
      </div>
    </main>
  );
}

function ErrorState({ message }) {
  return (
    <main className="mx-auto max-w-5xl">
      <div
        role="alert"
        className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm font-medium text-red-700"
      >
        {message}
      </div>
    </main>
  );
}
