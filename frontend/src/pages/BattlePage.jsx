import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Copy, LoaderCircle, Swords, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { ApiError, apiRequest } from "../services/api";

const ROUND_OPTIONS = [3, 5, 10, 15];

// AI-assisted refactor; battle requests retain the existing endpoints and payload fields.
export default function BattlePage() {
  const [room, setRoom] = useState(null);
  const [roundCount, setRoundCount] = useState(5);
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [questionStatus, setQuestionStatus] = useState("idle");
  const [questionAttempt, setQuestionAttempt] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState(null);
  const actionInProgress = useRef(false);
  const answerInProgress = useRef(false);
  const roomUpdateId = useRef(0);

  const roomCodeValue = room?.roomCode;
  const roomStatus = room?.status;

  async function createRoom() {
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    setBusy(true);
    setError("");

    try {
      const newRoom = await apiRequest("/battle/rooms", {
        method: "POST",
        body: JSON.stringify({ totalRounds: roundCount }),
      });
      setRoom(newRoom);
    } catch (requestError) {
      setError(requestError.message || "Unable to create a battle room.");
    } finally {
      actionInProgress.current = false;
      setBusy(false);
    }
  }

  async function joinRoom(event) {
    event.preventDefault();
    if (actionInProgress.current) return;

    const cleanCode = roomCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleanCode)) {
      setError("Enter a valid six-character room code.");
      return;
    }

    actionInProgress.current = true;
    setBusy(true);
    setError("");

    try {
      const joinedRoom = await apiRequest(`/battle/rooms/${cleanCode}/join`, {
        method: "POST",
      });
      setRoom(joinedRoom);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError && requestError.status === 409
          ? "This battle room is already full."
          : requestError.message || "Unable to join this battle room.",
      );
    } finally {
      actionInProgress.current = false;
      setBusy(false);
    }
  }

  async function startBattle() {
    if (actionInProgress.current || !roomCodeValue) return;
    actionInProgress.current = true;
    const currentUpdate = ++roomUpdateId.current;
    setBusy(true);
    setError("");

    try {
      const startedRoom = await apiRequest(`/battle/rooms/${roomCodeValue}/start`, {
        method: "POST",
      });
      if (currentUpdate === roomUpdateId.current) {
        setRoom(startedRoom);
      }
    } catch (requestError) {
      setError(requestError.message || "Unable to start this battle.");
    } finally {
      actionInProgress.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!roomCodeValue || roomStatus !== "WAITING") return undefined;

    let active = true;
    let polling = false;
    const pollRoom = async () => {
      if (polling) return;
      polling = true;
      const currentUpdate = roomUpdateId.current;
      try {
        const updatedRoom = await apiRequest(`/battle/rooms/${roomCodeValue}`);
        if (active && currentUpdate === roomUpdateId.current) {
          setRoom(updatedRoom);
          setError("");
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message || "Unable to refresh the battle room.");
        }
      } finally {
        polling = false;
      }
    };

    const interval = window.setInterval(() => void pollRoom(), 5000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [roomCodeValue, roomStatus]);

  useEffect(() => {
    if (!roomCodeValue || roomStatus !== "IN_PROGRESS") return undefined;

    let active = true;

    apiRequest(`/battle/rooms/${roomCodeValue}/questions`)
      .then((loadedQuestions) => {
        if (!active) return;
        setQuestions(loadedQuestions);
        setQuestionStatus("ready");
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.message || "Unable to load battle questions.");
        setQuestionStatus("error");
      });

    return () => {
      active = false;
    };
  }, [questionAttempt, roomCodeValue, roomStatus]);

  async function submitAnswer(event) {
    event.preventDefault();
    const question = questions[questionIndex];
    if (!question || answerInProgress.current || busy || result) return;

    const numericAnswer = Number(answer);
    if (answer.trim() === "" || !Number.isFinite(numericAnswer) || !Number.isInteger(numericAnswer)) {
      setError("Please enter a valid whole number.");
      return;
    }

    answerInProgress.current = true;
    setBusy(true);
    setError("");

    try {
      const answerResult = await apiRequest(`/battle/rooms/${roomCodeValue}/answers`, {
        method: "POST",
        body: JSON.stringify({
          questionId: question.questionId,
          answer: numericAnswer,
        }),
      });
      setResult(answerResult);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError && requestError.status === 409
          ? "You have already answered this question."
          : requestError.message || "Unable to submit your answer.",
      );
    } finally {
      answerInProgress.current = false;
      setBusy(false);
    }
  }

  function showNextQuestion() {
    setQuestionIndex((index) => index + 1);
    setAnswer("");
    setResult(null);
    setError("");
  }

  async function copyRoomCode() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable in this browser.");
      }
      await navigator.clipboard.writeText(roomCodeValue);
      setCopyMessage("Room code copied.");
      setError("");
    } catch {
      setCopyMessage("");
      setError("Unable to copy the code. Select the room code and copy it manually.");
    }
  }

  if (!room) {
    return (
      <main className="mx-auto max-w-3xl">
        <PageHeading
          eyebrow="Multiplayer arena"
          title="Banana Battle"
          description="Create a room for a friend or join one with a code."
        />
        <div className="grid gap-5 md:grid-cols-2">
          <CreateRoom
            rounds={roundCount}
            onSelectRounds={setRoundCount}
            onCreate={createRoom}
            busy={busy}
          />
          <JoinRoom
            code={roomCode}
            onChange={(value) => setRoomCode(value.toUpperCase())}
            onJoin={joinRoom}
            busy={busy}
          />
        </div>
        {error && <ErrorMessage>{error}</ErrorMessage>}
      </main>
    );
  }

  if (roomStatus === "WAITING") {
    return (
      <WaitingRoom
        room={room}
        busy={busy}
        error={error}
        copyMessage={copyMessage}
        isHost={Boolean(room.hostUserId)}
        onCopy={copyRoomCode}
        onStart={startBattle}
      />
    );
  }

  if (roomStatus !== "IN_PROGRESS") {
    return (
      <main className="mx-auto max-w-3xl">
        <PageHeading
          eyebrow="Battle room"
          title="Room status unavailable"
          description="The server returned a room status this screen cannot display."
        />
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Current status: {roomStatus || "unknown"}
        </p>
        {error && <ErrorMessage>{error}</ErrorMessage>}
      </main>
    );
  }

  const question = questions[questionIndex];
  const roundsComplete = questionStatus === "ready" && questions.length > 0 && !question;
  const totalRounds = questions.length || room.totalRounds;
  const displayRound = Math.min(questionIndex + 1, totalRounds);

  return (
    <main className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-950"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Back to Dashboard
          </Link>
          <p className="mt-5 text-sm font-semibold text-yellow-700">Battle room · {roomCodeValue}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Your turn</h1>
        </div>
        <p className="shrink-0 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700" aria-label={`Round ${displayRound} of ${totalRounds}`}>
          {displayRound} / {totalRounds}
        </p>
      </div>

      {(questionStatus === "idle" || questionStatus === "loading") && (
        <LoadingMessage>Loading battle questions...</LoadingMessage>
      )}
      {questionStatus === "error" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">Battle questions could not be loaded.</p>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <button
            type="button"
            onClick={() => {
              setError("");
              setQuestionStatus("idle");
              setQuestionAttempt((attempt) => attempt + 1);
            }}
            className="mt-5 rounded-lg bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Try again
          </button>
        </section>
      )}
      {questionStatus === "ready" && questions.length === 0 && (
        <LoadingMessage>The server returned no questions for this battle.</LoadingMessage>
      )}
      {roundsComplete && (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Your rounds are complete</h2>
          <p className="mt-2 text-sm text-slate-600">
            You have answered all {questions.length} questions in this room.
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex rounded-lg bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Back to Dashboard
          </Link>
        </section>
      )}
      {question && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <img
            src={question.questionImageUrl}
            className="mx-auto max-h-80 max-w-full object-contain"
            alt={`Battle question ${question.questionNumber}`}
          />
          <form onSubmit={submitAnswer} className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row">
            <label htmlFor="battle-answer" className="sr-only">Your numeric answer</label>
            <input
              id="battle-answer"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-lg font-semibold outline-none transition focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 disabled:bg-slate-50"
              type="number"
              step="1"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              disabled={busy || result !== null}
              required
            />
            <button
              type="submit"
              disabled={busy || result !== null || answer.trim() === ""}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy && <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" />}
              {busy ? "Checking..." : "Submit answer"}
            </button>
          </form>

          {result && (
            <div
              className={`mt-6 flex flex-col items-center gap-4 rounded-xl p-4 text-center sm:flex-row sm:justify-between ${result.correct ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}
              role="status"
            >
              <p>{result.correct ? "Correct answer." : "Not quite. Continue to the next round."}</p>
              <button
                type="button"
                onClick={showNextQuestion}
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-100"
              >
                Next question
              </button>
            </div>
          )}
        </section>
      )}
      {error && questionStatus !== "error" && <ErrorMessage>{error}</ErrorMessage>}
    </main>
  );
}

function PageHeading({ eyebrow, title, description }) {
  return (
    <header className="mb-8">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-yellow-700">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
      <p className="mt-3 text-slate-600">{description}</p>
    </header>
  );
}

function CreateRoom({ rounds, onSelectRounds, onCreate, busy }) {
  return (
    <section className="rounded-2xl bg-slate-950 p-6 text-white sm:p-7">
      <Swords className="text-yellow-300" aria-hidden="true" />
      <h2 className="mt-6 text-xl font-semibold">Create a room</h2>
      <p className="mt-2 text-sm leading-6 text-slate-300">Choose the length of your head-to-head challenge.</p>
      <div className="mt-5 grid grid-cols-4 gap-2" role="group" aria-label="Number of battle rounds">
        {ROUND_OPTIONS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => onSelectRounds(value)}
            aria-pressed={rounds === value}
            disabled={busy}
            className={`rounded-lg py-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 disabled:opacity-50 ${rounds === value ? "bg-yellow-300 text-slate-950" : "bg-white/10 text-white hover:bg-white/15"}`}
          >
            {value}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onCreate}
        disabled={busy}
        className="mt-6 w-full rounded-lg bg-yellow-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-yellow-200 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Creating room..." : "Create battle room"}
      </button>
    </section>
  );
}

function JoinRoom({ code, onChange, onJoin, busy }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
      <Users className="text-slate-700" aria-hidden="true" />
      <h2 className="mt-6 text-xl font-semibold text-slate-950">Join a room</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">Enter the six-character code shared by your opponent.</p>
      <form onSubmit={onJoin}>
        <label htmlFor="battle-room-code" className="sr-only">Battle room code</label>
        <input
          id="battle-room-code"
          className="mt-5 w-full rounded-lg border border-slate-300 px-4 py-3 text-center text-lg font-semibold uppercase tracking-[0.25em] outline-none transition placeholder:font-normal placeholder:tracking-normal focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
          maxLength={6}
          value={code}
          onChange={(event) => onChange(event.target.value)}
          placeholder="ABC123"
          autoComplete="off"
          disabled={busy}
        />
        <button
          type="submit"
          disabled={busy}
          className="mt-4 w-full rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Joining room..." : "Join battle"}
        </button>
      </form>
    </section>
  );
}

function WaitingRoom({ room, busy, error, copyMessage, isHost, onCopy, onStart }) {
  return (
    <main className="mx-auto max-w-2xl">
      <Link
        to="/dashboard"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to Dashboard
      </Link>
      <section className="rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-10">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-xl bg-yellow-100 text-yellow-800">
          <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />
        </span>
        <p className="mt-6 text-sm font-semibold uppercase tracking-[0.16em] text-yellow-700">Waiting room</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Share your battle code</h1>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <code className="rounded-lg bg-slate-100 px-5 py-3 text-2xl font-semibold tracking-[0.2em] text-slate-950">
            {room.roomCode}
          </code>
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Copy size={16} aria-hidden="true" /> Copy code
          </button>
        </div>
        {copyMessage && <p className="mt-3 text-sm text-emerald-700" role="status">{copyMessage}</p>}
        <p className="mt-4 text-sm text-slate-600">Waiting for another player to join · {room.totalRounds} rounds</p>
        {isHost && room.guestUserId && (
          <button
            type="button"
            onClick={onStart}
            disabled={busy}
            className="mt-7 rounded-lg bg-yellow-300 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-yellow-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Starting battle..." : "Start battle"}
          </button>
        )}
        {error && <ErrorMessage>{error}</ErrorMessage>}
      </section>
    </main>
  );
}

function LoadingMessage({ children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-medium text-slate-600" role="status">
      <LoaderCircle className="mx-auto mb-3 text-yellow-600 motion-safe:animate-spin" aria-hidden="true" />
      {children}
    </div>
  );
}

function ErrorMessage({ children }) {
  return (
    <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
      {children}
    </p>
  );
}
