# Realtime Grocery List Manager

A full-stack MERN application for collaborative grocery planning with group privacy, JWT authentication, item CRUD, category grouping, purchase tracking, and realtime updates through Server-Sent Events.

## Tech Stack

- React + Vite + TailwindCSS
- Node.js + Express.js
- MongoDB + Mongoose
- JWT + bcrypt
- Server-Sent Events

## Setup

1. Install dependencies:

```bash
npm run install:all
```

2. Create the server environment file:

```bash
cp server/.env.example server/.env
```

3. Edit `server/.env` with a standard MongoDB driver URI:

```bash
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster.example.mongodb.net/grocery-manager
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_ORIGIN=http://localhost:5173
PORT=5000
```

4. Run both apps:

```bash
npm run dev
```

The client runs at `http://localhost:5173` and the server at `http://localhost:5000`.

## Demo Flow

1. Register a user.
2. A default family group and weekly grocery list are created automatically.
3. Add grocery items by category.
4. Open the same account/list in another browser window.
5. Add, edit, delete, or mark items purchased and watch both windows update in realtime.
