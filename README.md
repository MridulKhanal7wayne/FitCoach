# FitCoach

FitCoach is a fitness coaching and training-management application built
to help coaches manage students and review their training and nutrition
activity.

## Live Application

-   **Frontend:** https://fit-coach-henna-one.vercel.app
-   **Backend API:** https://fitcoach-kpjr.onrender.com
-   **Health check:** https://fitcoach-kpjr.onrender.com/health

> The backend is hosted on Render, the frontend on Vercel, and
> PostgreSQL is hosted on Neon.

## Features

Based on the current application structure, FitCoach includes:

-   Coach authentication using an HTTP-only JWT cookie
-   Coach dashboard and student management
-   Workout records
-   Meal and nutrition records
-   Coach feedback
-   Daily and weekly summaries
-   Food-related endpoints

Coaches can create student accounts. Student creation is restricted to
authenticated users with the `coach` role.

## Technology Stack

### Frontend

-   React
-   Vite
-   React Router
-   Axios
-   Tailwind CSS

### Backend

-   Node.js
-   Express
-   PostgreSQL
-   Drizzle ORM
-   JSON Web Tokens (JWT)
-   Cookie Parser
-   Express Rate Limit

### Infrastructure

-   **Frontend hosting:** Vercel
-   **Backend hosting:** Render
-   **Database:** Neon PostgreSQL
-   **Source control:** GitHub

## Repository Structure

``` text
FitCoach/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── db/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── server.js
│   ├── drizzle/
│   ├── drizzle.config.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── public/
│   ├── src/
│   │   └── services/
│   │       └── api.js
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Getting Started

### Prerequisites

-   Node.js and npm
-   Git
-   PostgreSQL, or Docker Desktop with PostgreSQL

### 1. Clone the repository

``` bash
git clone https://github.com/MridulKhanal7wayne/FitCoach.git
cd FitCoach
```

### 2. Configure the backend

``` bash
cd backend
npm install
```

Create `backend/.env` using `backend/.env.example` as a reference.

  -----------------------------------------------------------------------
  Variable                            Purpose
  ----------------------------------- -----------------------------------
  `PORT`                              Backend server port; defaults to
                                      `8000` locally

  `DATABASE_URL`                      PostgreSQL connection string

  `JWT_SECRET`                        Secret used to sign JWTs; use a
                                      long, random value

  `FRONTEND_URL`                      Exact frontend origin allowed by
                                      CORS

  `NODE_ENV`                          Use `development` locally and
                                      `production` when deployed

  `COACH_NAME`                        Name used by the coach seed script

  `COACH_EMAIL`                       Email used by the coach seed script

  `COACH_PASSWORD`                    Password used by the coach seed
                                      script
  -----------------------------------------------------------------------

Never commit `.env` files or real credentials to GitHub.

### 3. Run database migrations

From the `backend` directory, after setting `DATABASE_URL` to the
database you intend to migrate:

``` bash
npm run db:migrate
```

To generate migrations after changing the Drizzle schema:

``` bash
npm run db:generate
```

**Important:** `db:migrate` applies migrations to the database
referenced by `DATABASE_URL`. Confirm the target database before running
it, and keep a backup before applying migrations to an important
database.

### 4. Start the backend

From `backend/`:

``` bash
npm run dev
```

The backend uses port `8000` by default unless `PORT` is set.

### 5. Configure and start the frontend

Open a second terminal:

``` bash
cd frontend
npm install
```

Create `frontend/.env.local`:

``` env
VITE_API_URL=http://localhost:8000/api
```

Start the Vite development server:

``` bash
npm run dev
```

Vite prints the local frontend URL in the terminal, commonly
`http://localhost:5173`.

For production, configure `VITE_API_URL` in the hosting provider's
environment settings:

``` env
VITE_API_URL=https://fitcoach-kpjr.onrender.com/api
```

Vite variables prefixed with `VITE_` are included in the browser bundle.
Do not put database credentials, JWT secrets, or other private values in
frontend environment variables.

## Available Scripts

### Backend

Run these from `backend/`:

  Command                 Description
  ----------------------- -----------------------------------------------
  `npm run dev`           Start the backend with the development runner
  `npm start`             Start the production server
  `npm run db:generate`   Generate Drizzle migration files
  `npm run db:migrate`    Apply pending database migrations
  `npm run db:studio`     Open Drizzle Studio

### Frontend

Run these from `frontend/`:

  Command             Description
  ------------------- --------------------------------------
  `npm run dev`       Start the Vite development server
  `npm run build`     Create a production build in `dist/`
  `npm run preview`   Preview the production build locally
  `npm run lint`      Run ESLint

## API Overview

All API requests use the backend base URL. The frontend uses
`VITE_API_URL` as its base URL.

### Authentication

  -----------------------------------------------------------------------
  Method                  Endpoint                Description
  ----------------------- ----------------------- -----------------------
  `POST`                  `/api/auth/login`       Log in

  `POST`                  `/api/auth/logout`      Log out

  `GET`                   `/api/auth/me`          Get the authenticated
                                                  user

  `POST`                  `/api/auth/students`    Create a student
                                                  account (coach only)
  -----------------------------------------------------------------------

### Coach

  -------------------------------------------------------------------------------------------------
  Method                  Endpoint                                          Description
  ----------------------- ------------------------------------------------- -----------------------
  `GET`                   `/api/coach/students`                             List students (coach
                                                                            only)

  `GET`                   `/api/coach/students/:studentId/workouts`         Get a student's
                                                                            workouts

  `GET`                   `/api/coach/students/:studentId/meals`            Get a student's meals

  `GET`                   `/api/coach/students/:studentId/summary/daily`    Get a student's daily
                                                                            summary

  `GET`                   `/api/coach/students/:studentId/summary/weekly`   Get a student's weekly
                                                                            summary
  -------------------------------------------------------------------------------------------------

Additional routes are available for meal feedback and summary feedback.
See `backend/src/routes/coach.routes.js` for the current route
definitions.

### Health Check

``` http
GET /health
```

Returns a basic API health response.

## Database

The application uses PostgreSQL with Drizzle ORM.

The current application schema includes:

-   `users`
-   `workouts`
-   `meals`
-   `foods`
-   `meal_items`
-   `coach_feedback`
-   `training_plans`

The schema also defines enums for user roles, workout categories,
workout feelings, meal types, calorie modes, and training-plan statuses.

## Authentication and Security Notes

-   Authentication uses a JWT stored in an HTTP-only cookie.
-   In production, the cookie is configured for secure cross-site use.
-   The backend uses CORS with credentials. Set `FRONTEND_URL` to the
    exact deployed frontend origin, without a path such as `/login`.
-   The frontend Axios client must send credentials for cookie-based
    authentication.
-   Use a strong, unique `JWT_SECRET` of at least 32 characters.
-   Do not commit `.env` files, passwords, database URLs, JWT secrets,
    session cookies, or database backups.
-   Rotate any credential that has accidentally been exposed.

## Deployment

### Frontend --- Vercel

Configure the Vercel project with:

-   **Root Directory:** `frontend`
-   **Framework Preset:** Vite
-   **Build Command:** `npm run build`
-   **Output Directory:** `dist`
-   **Install Command:** `npm install`
-   **Environment Variable:**
    `VITE_API_URL=https://fitcoach-kpjr.onrender.com/api`

### Backend --- Render

Configure the Render web service with:

-   **Root Directory:** `backend`
-   **Build Command:** `npm install`
-   **Start Command:** `npm start`

Set the required backend environment variables in the Render dashboard.
Set `FRONTEND_URL` to:

``` text
https://fit-coach-henna-one.vercel.app
```

Use the Neon PostgreSQL connection string as `DATABASE_URL`. Do not put
it in source code or commit it to GitHub.

### Database --- Neon

The production database is hosted on Neon PostgreSQL. Run migrations
deliberately against the intended Neon database and verify the schema
after migration.

## Contributing

1.  Create a branch for your change.
2.  Make and test the change locally.
3.  Run the frontend build and relevant backend checks.
4.  Commit your changes with a descriptive message.
5.  Push the branch and open a pull request.

## License

No license has been specified for this repository yet. All rights remain
with the copyright holder unless a license is added.
