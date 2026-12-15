# Markit

Save and organise your bookmarks. Paste a URL and Markit scrapes the title, description, and thumbnail automatically. Group bookmarks into collections and access them from any browser.

## Try the demo

Select **Try the demo** on the sign-in screen to explore a sample library without registering. Changes stay in this tab’s session storage across refreshes. Exit the demo or close the tab to discard them. New links use the domain as an editable title so the demo never submits your URLs to the scraping API.

## Languages

Markit supports English and Brazilian Portuguese. The first supported browser language sets the default, falling back to English. Choose a language on the sign-in screen or under Account to save a preference in this browser. Sample bookmarks use the language selected when the demo starts. Switching languages leaves saved content untouched.

Run the frontend tests from the frontend directory with `node --test tests/*.test.mjs`.

## Tech Stack

**Frontend** — React 19, React Router 7, TypeScript, Vite, Tailwind CSS v4, Sonner, Iconoir
**Backend** — FastAPI, SQLAlchemy (SQLite), JWT auth (python-jose), bcrypt, BeautifulSoup4 + HTTPX

## Project Structure

```
markit/
├── backend/              # FastAPI API
│   ├── app/
│   │   ├── models/       # SQLAlchemy models (User, Bookmark, Collection)
│   │   ├── schemas/      # Pydantic request/response schemas
│   │   ├── routers/      # Endpoint handlers
│   │   ├── services/     # Business logic (scraping)
│   │   └── dependencies/ # Auth (JWT) and DB session
│   └── requirements.txt
└── markit/               # React frontend
    └── src/
        ├── components/   # UI components
        ├── pages/        # Route-level pages
        ├── services/     # API client functions
        ├── lib/          # Utilities and event bus
        └── types/        # TypeScript interfaces
```

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 20+

### Backend

```bash
cd backend
pip install -r requirements.txt
```

Create `backend/.env` from `backend/.env.example` and set a random `SECRET_KEY` (the server refuses to start without one):

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

For local development over plain HTTP, set `COOKIE_SECURE=false`.

```bash
uvicorn app.main:app --reload
# API running at http://localhost:8000
# Interactive docs at http://localhost:8000/docs
```

### Frontend

```bash
cd markit
npm install
```

Create `markit/.env`:

```env
VITE_API_URL=http://localhost:8000
```

Authentication uses an HttpOnly session cookie, so tokens are never stored in the browser.

```bash
npm run dev
# App running at http://localhost:5173
```

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/users/register` | Create an account |
| `POST` | `/users/login` | Sign in and receive a JWT |
| `GET` | `/users/me` | Get current user profile |
| `GET` | `/bookmarks/` | List bookmarks |
| `POST` | `/bookmarks/scrape` | Scrape metadata from a URL |
| `POST` | `/bookmarks/` | Save a bookmark |
| `DELETE` | `/bookmarks/{id}` | Delete a bookmark |
| `GET` | `/collections/` | List collections |
| `POST` | `/collections/` | Create a collection |
| `DELETE` | `/collections/{id}` | Delete a collection |
