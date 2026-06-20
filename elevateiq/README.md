# 🏢 ElevateIQ — KONE Elevator Predictive Maintenance Platform

> AI-powered predictive maintenance system for 100 elevators across Chennai.
> Built with React, Node.js, MongoDB, Three.js, and Recharts.

---

## 🚀 Quick Start (Local Dev)

### Step 1 — Get MongoDB

**Option A: MongoDB Atlas (Recommended — Free Cloud DB)**
1. Go to [https://cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a free account → Create a free cluster
3. Click **Connect** → **Drivers** → Copy your connection string
4. It looks like: `mongodb+srv://username:password@cluster.mongodb.net/elevateiq`

**Option B: Install MongoDB locally**
- Download from: [https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)
- Run: `mongod` (starts local MongoDB on port 27017)

---

### Step 2 — Configure Backend

Edit `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/elevateiq
GEMINI_API_KEY=your_gemini_api_key_here   # Optional — works without it in demo mode
NODE_ENV=development
```

---

### Step 3 — Start Backend

```bash
cd backend
npm install
npm run dev
```

Expected output:
```
✅ MongoDB connected
🌱 Seeding 100 elevators...
✅ Seeded 100 elevators.
🚀 ElevateIQ Backend running on port 5000
```

---

### Step 4 — Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Open: **http://localhost:5173**

---

## 📁 Project Structure

```
elevateiq/
├── frontend/                    # React + Vite Dashboard
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   │   ├── Layout.jsx       # Sidebar + topbar
│   │   │   ├── ElevatorCard.jsx # Elevator status card
│   │   │   ├── HealthRing.jsx   # SVG health gauge
│   │   │   ├── AlertFeed.jsx    # Live alert feed
│   │   │   └── ElevatorVisualization.jsx  # 3D Three.js elevator
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx    # Main fleet overview
│   │   │   ├── ElevatorDetail.jsx  # Single elevator deep-dive
│   │   │   ├── Analytics.jsx    # Charts & statistics
│   │   │   └── Copilot.jsx      # AI maintenance chat
│   │   └── context/
│   │       └── ElevatorContext.jsx  # Global state + WebSocket
│   └── index.css                # Design system
│
├── backend/                     # Node.js + Express API
│   ├── src/
│   │   ├── index.js             # Main server + Socket.io + cron
│   │   ├── models/
│   │   │   ├── Elevator.js      # Elevator schema
│   │   │   └── Alert.js         # Alert schema
│   │   ├── routes/
│   │   │   ├── elevators.js     # GET /api/elevators
│   │   │   ├── alerts.js        # GET /api/alerts
│   │   │   └── copilot.js       # POST /api/copilot/chat
│   │   ├── simulator/
│   │   │   └── elevatorSimulator.js  # Digital Twin engine
│   │   └── services/
│   │       └── healthScore.js   # Health formula
│   └── .env                     # Config (fill in your MongoDB URI)
│
├── docker-compose.yml
└── .github/workflows/deploy.yml
```

---

## 🔑 Key Features

| Feature | Description |
|---|---|
| **Digital Twin** | 100 elevators simulated with realistic sensor data, updated every 5 seconds |
| **Live Dashboard** | Real-time WebSocket updates, filterable elevator grid |
| **Health Score** | Composite 0–100% score (temperature + usage + vibration + brake + faults) |
| **Failure Prediction** | Heuristic-based failure probability (ML model in M3) |
| **3D Visualization** | Three.js animated elevator shaft on detail page |
| **Maintenance Copilot** | AI chat assistant with Gemini API (works in demo mode too) |
| **Alert System** | Auto-generated alerts for critical elevators |
| **Analytics** | Charts: risk ranking, health distribution, building comparison |

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/elevators` | All elevators + fleet summary |
| GET | `/api/elevators/:id` | Single elevator detail |
| GET | `/api/elevators/stats/top-risk` | Top 10 riskiest |
| GET | `/api/alerts` | Active alerts |
| PATCH | `/api/alerts/:id/resolve` | Resolve alert |
| POST | `/api/copilot/chat` | AI chat message |

---

## 🤖 Copilot (AI Chat)

Works in two modes:
1. **Demo Mode** (no API key) — Pre-programmed intelligent responses using live data
2. **Gemini Mode** — Full LLM responses using Google's Gemini Pro

Get a free Gemini API key: [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)

---

## 🐳 Docker Deployment

```bash
# Build and run everything
docker compose up --build

# Access at http://localhost:3000
```

---

## 👨‍💻 Built by
KONE ElevateIQ Team — CSE Students
Powered by React · Node.js · MongoDB · Three.js · Recharts · Socket.io
