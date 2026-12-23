# 🍌 Banana Quiz

A full-stack educational puzzle game that challenges players to solve image-based number and logic puzzles. Built as a university enterprise software project, Banana Quiz combines interactive gameplay with authenticated user accounts, persistent progress, and an external puzzle API.

**[Play the live demo](https://banana-quiz.onrender.com)** · [View CI/CD runs](https://github.com/SaishTiwari/banana-quiz/actions)

> The free hosting service may take a minute or two to wake up after inactivity.

## Features

- **Classic Quiz:** solve individual puzzles against the timer.
- **Banana Journey:** progress through increasingly challenging levels.
- **Daily Banana:** complete a new five-question challenge each day.
- **Banana Battle:** create or join a room and compete with a friend.
- **User accounts:** register, sign in, and track your progress.

## Technology

| Layer | Stack |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS |
| Backend | Java 21, Spring Boot, Spring Security, Spring Data JPA |
| Database | PostgreSQL (Neon) |
| Integration | External Banana puzzle API, REST/JSON |
| Deployment | Docker, Render, GitHub Actions |

The React client communicates with the Spring Boot API. The server handles authentication, CSRF protection, answer validation, puzzle retrieval, and progress persistence. In production, Spring Boot also serves the compiled React application from a single container.

## Run locally

Requirements: Java 21, Node.js 24, npm, and a running PostgreSQL database named `banana_quiz`.

From the repository root, configure local database credentials and start the backend:

```bash
cd backend
export DB_USERNAME=your_postgres_username
export DB_PASSWORD=your_postgres_password
./mvnw spring-boot:run
```

In another terminal, from the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite forwards API requests to the backend on port 8080.

## Repository structure

- `frontend/` — React pages, components, and API clients
- `backend/` — Java REST controllers, services, data models, repositories, and tests
- `Dockerfile` and `render.yaml` — production build and hosting configuration
- `.github/workflows/ci-cd.yml` — automated build, test, and deployment pipeline

## CI/CD

GitHub Actions builds the React app, runs the existing Spring Boot tests with a temporary PostgreSQL database, and validates the production Docker image. On a successful push to `deploy-render-neon`, it deploys the exact tested commit to Render. Production database credentials and the deploy hook are stored outside the repository.

## Current limitations

- Server-side sign-out is not yet integrated into the frontend.
- The Journey preview mirrors backend level settings locally; these can drift if the settings change.
- The frontend has a build and lint command but no automated test runner yet.

Built by [Saish Tiwari](https://github.com/SaishTiwari) as part of Software for Enterprise coursework.

## AI assistance disclosure

GitHub Copilot was used to generate and substantially modify portions of this frontend, including shared API/auth handling, game event handling, responsive navigation and layouts, and documentation. The API client and game-page refactors include source comments identifying AI assistance. ChatGPT assisted with deployment, CI/CD, and the consolidated README. The student remains responsible for reviewing and understanding the implementation, validating it against the running backend, and disclosing AI use in accordance with university policy.
