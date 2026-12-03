# Backend issue report

## Session logout is not available to the frontend

- **Description:** The frontend has no documented server-side logout operation in its current API contract. `authService.logoutUser()` previously returned success without contacting the server, which could make the UI imply that the session had ended when its cookie remained valid.
- **Affected API endpoint:** No logout endpoint is currently known to the frontend; no path or method is assumed here.
- **Expected behaviour:** An authenticated user can request server-side session invalidation. The server invalidates the Spring session, expires or clears the session cookie, applies its configured CSRF policy, and returns a documented success response.
- **Actual behaviour:** The frontend cannot invalidate the session. The sign-out control now shows that sign-out is unavailable and that the session is still active; it does not send an invented request or claim success.
- **Recommended backend fix:** Provide and document the existing or intended logout operation, including its exact path, HTTP method, CSRF requirements, response status/body, and session-cookie behavior. Once that contract is available, the frontend can call it and navigate to sign-in only after successful invalidation.
- **Relevant frontend files:** [`src/services/authService.js`](./src/services/authService.js), [`src/components/AppLayout.jsx`](./src/components/AppLayout.jsx).

## Journey preview configuration is not exposed before session start

- **Description:** The Journey start response includes the question list and `timeLimitSeconds`, but it also creates the timed session. Calling it just to populate the preview would consume the level timer before the player selects Start Level.
- **Affected API endpoint:** `POST /api/journey/start` returns the values only while starting a game. No read-only Journey configuration endpoint is currently available to the frontend.
- **Expected behaviour:** The frontend can retrieve the current level's question count and time limit without creating a session or starting its countdown.
- **Actual behaviour:** The preview mirrors the current server configuration in `JourneyPage.jsx`: question count equals level number, with limits of 30, 45, 60, 60, 60, 75, 90, 105, 120, and 120 seconds. These values can drift if the server configuration changes.
- **Recommended backend fix:** Consider exposing a read-only configuration response with the current level's question count and time limit. Do not include question answers or create a timed session in this response.
- **Relevant frontend file:** [`src/pages/JourneyPage.jsx`](./src/pages/JourneyPage.jsx).

The backend was not modified. Its current Journey configuration and controller response were inspected read-only to confirm the values and existing API contract. No other backend defects have been confirmed.
