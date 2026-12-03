# Banana Quiz frontend

The Banana Quiz frontend is a React single-page application built with Vite and Tailwind CSS. It communicates with the existing Java/Spring Boot API through same-origin `/api` requests. The frontend does not contain quiz answer keys or make authorization decisions on behalf of the server.

## Run locally

Requirements: Node.js and npm. Start the Spring Boot API on `http://localhost:8080` before exercising authenticated and game flows.

```bash
npm ci
npm run dev
```

Vite proxies `/api` to `http://localhost:8080` in [`vite.config.js`](./vite.config.js). Available quality commands:

```bash
npm run lint
npm run build
```

There is currently no automated test runner or `npm test` script configured.

## Frontend organization

- [`src/App.jsx`](./src/App.jsx) declares public login/registration routes, protected game routes, the shared application layout, and the not-found page.
- [`src/components/ProtectedRoute.jsx`](./src/components/ProtectedRoute.jsx) checks the current session before rendering protected routes. It distinguishes an unauthenticated response from a network/server failure and preserves the requested route for post-login navigation. This is a user-experience guard, not a substitute for backend authorization.
- [`src/components/AppLayout.jsx`](./src/components/AppLayout.jsx) provides the responsive primary navigation, profile entry, and session-expiry handling.
- [`src/pages/`](./src/pages) contains the dashboard, profile, login, registration, Classic Quiz, Journey, Daily Banana, and Banana Battle screens. Page state is kept local to the relevant flow; there is no separate global state library.
- [`src/services/api.js`](./src/services/api.js) is the shared HTTP client. It includes session cookies, obtains and attaches the CSRF token for non-safe methods, parses JSON/text responses, surfaces HTTP/network failures, and signals expired sessions.
- [`src/services/authService.js`](./src/services/authService.js) owns registration, login, current-user lookup, and the currently unavailable server logout operation.
- [`src/services/quizService.js`](./src/services/quizService.js) owns the existing Classic Quiz question and answer calls.
- [`src/index.css`](./src/index.css) provides global typography, focus treatment, and reduced-motion behavior. Page layouts use Tailwind utility classes and the existing charcoal/yellow visual identity.

## API integration

The client uses the existing endpoint paths and request shapes shown below; no endpoint is added by this frontend.

| Flow | Method and path | Request data used by the frontend |
| --- | --- | --- |
| Register | `POST /api/auth/register` | `{ name, email, password }` |
| Login | `POST /api/auth/login` | `{ email, password }` |
| Current user | `GET /api/auth/me` | — |
| CSRF token | `GET /api/auth/csrf` | The response supplies `token` and optionally `headerName`. |
| Classic question | `GET /api/banana/question` | — |
| Classic answer | `POST /api/banana/answer` | `{ questionId, answer }` |
| Daily challenge | `GET /api/daily/today` | — |
| Daily answer | `POST /api/daily/answer` | `{ questionId, answer }` |
| Start Journey | `POST /api/journey/start` | — |
| Journey answer | `POST /api/journey/answer` | `{ sessionId, questionId, answer }` |
| Create battle room | `POST /api/battle/rooms` | `{ totalRounds }` |
| Join battle room | `POST /api/battle/rooms/{roomCode}/join` | — |
| Read battle room | `GET /api/battle/rooms/{roomCode}` | — |
| Start battle | `POST /api/battle/rooms/{roomCode}/start` | — |
| Read battle questions | `GET /api/battle/rooms/{roomCode}/questions` | — |
| Submit battle answer | `POST /api/battle/rooms/{roomCode}/answers` | `{ questionId, answer }` |

Every request includes browser credentials for the Spring session. Non-safe methods include the CSRF header returned by the existing CSRF endpoint. The token is kept in memory only. Passwords remain in component state only while forms are active and are sent in the request body; the frontend does not persist passwords or session credentials in browser storage. Question answers are submitted to the server and are not read from question data before submission.

The frontend currently has no known server-side logout endpoint. The sign-out control explicitly reports this limitation rather than claiming that a session was invalidated; see [`BACKEND_ISSUES.md`](./BACKEND_ISSUES.md).

## Event handling and accessibility

- Authentication, answer, and room actions use form submissions where appropriate, validate input before sending requests, and disable pending controls.
- Synchronous refs guard against duplicate login/registration, Journey, Daily, and Battle submissions where state updates alone could race.
- Countdown intervals, polling intervals, animation listeners, and modal keyboard listeners are cleaned up when their owning component unmounts or state changes.
- Session expiry is handled centrally; protected-route network failures offer a retry rather than being misreported as an expired login.
- Inputs have labels, interactive controls have visible focus states, and status/error feedback uses live or alert semantics. Reduced-motion preferences are respected by global styles and motion-sensitive components.
- After registration, the frontend checks the current session and uses the existing login request if registration did not establish one. Passwords are never passed in route state or browser storage.
- The Journey preview mirrors the current server configuration: the question count equals the level number, and the per-level time limits are 30, 45, 60, 60, 60, 75, 90, 105, 120, and 120 seconds. The preview does not start a session; the countdown begins only after Start Level creates one. Keep this display mapping synchronized with the backend configuration.

## Assessment evidence

| Assessment pillar | Frontend evidence |
| --- | --- |
| Version control | The route tree in [`App`](./src/App.jsx), shared-shell separation in [`AppLayout`](./src/components/AppLayout.jsx), and page/service boundaries under [`src/pages/`](./src/pages) and [`src/services/`](./src/services/) give focused files for incremental commits. Keep commits scoped to one behavior or UI concern; do not commit generated `dist/` output. |
| Event-driven programming | `LoginPage.submit` and `RegisterPage.submit` validate and guard authentication forms; `DailyPage.submitAnswer` and its `updateCountdown` handle the daily flow; `JourneyPage.startJourney`, `submitAnswer`, and its timer/advance effects handle Journey progression; `BattlePage.createRoom`, `joinRoom`, `startBattle`, `submitAnswer`, and waiting-room polling handle multiplayer actions; `QuizPage.handleSubmit`, `fetchQuestion`, and countdown/animation effects handle Classic Quiz. These live in [`src/pages/`](./src/pages). |
| Interoperability | `apiRequest` and `refreshCsrfToken` in [`src/services/api.js`](./src/services/api.js) handle cookies, CSRF, response parsing, HTTP/network errors, and the session-expiry event. `registerUser`, `loginUser`, and `getCurrentUser` are in [`src/services/authService.js`](./src/services/authService.js); `quizService.getQuestion` and `quizService.submitAnswer` are in [`src/services/quizService.js`](./src/services/quizService.js). Daily, Journey, and Battle retain their existing endpoint calls through `apiRequest`. |
| Virtual identity | `RegisterPage.submit` and `LoginPage.submit` in [`src/pages/RegisterPage.jsx`](./src/pages/RegisterPage.jsx) and [`src/pages/LoginPage.jsx`](./src/pages/LoginPage.jsx) handle the forms; `getCurrentUser` and `logoutUser` are in [`src/services/authService.js`](./src/services/authService.js); `ProtectedRoute` in [`src/components/ProtectedRoute.jsx`](./src/components/ProtectedRoute.jsx) gates client navigation; `AppLayout` in [`src/components/AppLayout.jsx`](./src/components/AppLayout.jsx) listens for expired sessions. Passwords and session credentials are not persisted by the frontend. |

## Known limitations

- The backend must be running for registration, authentication, protected routes, and all game modes. The Vite proxy target is local development configuration.
- No logout operation is wired because the frontend has no documented server logout contract. The current session may remain active until the backend invalidates or expires it.
- Journey preview metadata is not exposed by a read-only API. The frontend currently mirrors the existing server configuration so it can show details before creating a timed session; a backend configuration endpoint would remove the risk of the two values drifting.
- The current package scripts provide lint and production build checks but no automated frontend test suite.
- Frontend route protection improves navigation only; Spring Security must enforce all authorization and session invalidation server-side.

## AI assistance disclosure

GitHub Copilot was used to generate and substantially modify portions of this frontend, including shared API/auth handling, game event handling, responsive navigation and layouts, and this documentation. The API client and game-page refactors include source comments identifying AI assistance. The student remains responsible for reviewing and understanding the implementation, validating it against the running backend, and disclosing AI use in accordance with university policy.
