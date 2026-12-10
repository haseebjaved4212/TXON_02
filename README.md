![Student Directory — Academic Registry Banner](assets/readme-banner.jpg)

# Student Directory

A full-stack Student Directory application built for the TXON Full Stack Development Internship using Node.js, Express.js, local JSON file storage, HTML5, CSS3, and Vanilla JavaScript.

## Features

- View enrolled students in a responsive grid with initials avatars and optional registration dates.
- Add new students via `POST /api/students` with client and server-side validation.
- Live search students by name without refreshing the page.
- Persistent storage in `data/students.json` across server restarts (auto-initialized if missing).
- Sophisticated Maroon editorial academic theme with accessible focus states and `prefers-reduced-motion` support.

## Project Structure

- `server.js` — Express application and REST API endpoints (`GET /api/students`, `POST /api/students`)
- `storage.js` — Safe JSON file initialization, validation, and atomic persistence (`data/students.json`)
- `public/index.html` — Semantic HTML5 layout
- `public/favicon.jpg` — Application favicon icon
- `public/css/styles.css` — Sophisticated Maroon design tokens and responsive styling
- `public/js/api.js` — Fetch API client helpers
- `public/js/render.js` — Pure DOM rendering utilities
- `public/js/app.js` — Application state and event handlers
- `assets/readme-banner.jpg` — Project README banner

## Getting Started

```bash
npm install
npm start
```

Then open `http://localhost:3000` in your browser.
