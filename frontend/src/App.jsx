
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";

import DashboardPage from "./pages/DashboardPage";
import QuizPage from "./pages/QuizPage";
import ProfilePage from "./pages/ProfilePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import JourneyPage from "./pages/JourneyPage";
import DailyPage from "./pages/DailyPage";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";
import BattlePage from "./pages/BattlePage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/quiz" element={<QuizPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/journey" element={<JourneyPage />} />
            <Route path="/daily" element={<DailyPage />} />
            <Route path="/battle" element={<BattlePage />} />
          </Route>
        </Route>
        <Route
          path="*"
          element={
            <main className="mx-auto max-w-xl px-4 py-20 text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-yellow-700">404 · Page not found</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">That page isn&apos;t here</h1>
              <p className="mt-3 text-sm text-slate-600">The address may have changed, or the page may no longer be available.</p>
              <Link to="/dashboard" className="mt-6 inline-flex rounded-lg bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
                Return to Banana Quiz
              </Link>
            </main>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
