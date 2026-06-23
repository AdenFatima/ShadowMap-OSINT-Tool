# 🗺️ ShadowMap: Multi-Source OSINT Tool

ShadowMap is a high-performance, professional Open Source Intelligence (OSINT) tool designed to perform rapid, multi-threaded investigations on username presence, email breach exposure, and reverse image mapping. 

Built with **Next.js 16 (React 19)** for the frontend and **Node.js/Express** for the backend, ShadowMap incorporates modern 3D visualizations, stateful JWT session management, and a **custom CPU-aware Multi-threaded Worker Pool** to aggregate intelligence feeds in parallel without blocking the server event loop.

---

## 🌟 Key Features

### 🔍 1. Username Reconnaissance (Parallel Checks)
Checks target accounts across multiple social, blogging, and gaming platforms simultaneously:
* **Platforms Checked:** GitHub, X (Twitter), Reddit, Pinterest, Chess.com, and Instagram.
* **Architecture:** Scrapers are dispatchable Node.js modules executed inside separate OS-level worker threads.
* **Worker Thread Pool:** A CPU-core detection algorithm (`threadPool.js`) automatically assigns the ideal number of concurrent workers. It reserves exactly 2 CPU cores for the host OS and system processes, preventing denial of service (DoS) and ensuring optimal throughput.

### 📧 2. Email Reconnaissance (Breach Lookup)
Looks up target emails against massive data breaches and stealer logs:
* **Provider:** Proxied through the **Intelbase API**.
* **Output:** Extracts security indexes, data breach counts, specific breach sources, and compromised records from stealer logs.

### 🖼️ 3. Reverse Image Reconnaissance (Visual Search)
An advanced visual search engine proxying requests directly through Yandex AppHost:
* **Features:** Supports image uploads (up to 10MB limit) to retrieve exact visual matches, visually similar images, identified objects, OCR-parsed text inside the image, and classification tags.
* **Safety:** Integrated server-side security checks validating response endpoints to prevent SSRF (Server-Side Request Forgery) vectors.

### 📊 4. Search Audit History
Every username, email, and image recon search is saved to a **MongoDB** database:
* **Audit States:** Tracks tasks as `Processing`, `Completed`, or `Failed`.
* **Stateful Logging:** Saves the entire aggregated JSON response directly into the user's history schema for historical lookup and reporting.

### 🛡️ 5. User Security & Access Control
* **JWT Authentication:** Features stateless cookie-based JSON Web Tokens for authentication and session protection across endpoints.
* **Password Security:** Safe password hashing with **bcryptjs** (10 salt rounds).
* **Security Headers:** Express backend is secured using **Helmet** for HTTP header protection and rate limits.

---

## 📂 Project Architecture

```
Complete-project@Beta/
├── Backend/                    # Express API Backend
│   ├── middleware/             # Authentication & verification middlewares
│   ├── models/                 # MongoDB Mongoose models (User, History, Message)
│   ├── routes/                 # API endpoint handlers (Auth, Recon, History, Contact)
│   ├── scrapers/               # Platform-specific lookup modules
│   ├── uploads/                # Temporary directory for uploaded images (.gitkeep included)
│   ├── .env.example            # Environment variables configuration template
│   ├── package.json            # Node.js backend dependencies & scripts
│   ├── server.js               # Entry point of the Express server
│   └── threadPool.js           # Multi-threaded worker pool setup
│
├── Frontend/                   # Next.js 16 Frontend (React 19)
│   ├── app/                    # Next.js app directory
│   ├── public/                 # Static assets (icons, layouts)
│   ├── src/                    # Components, views, contextual states, styling
│   │   ├── components/         # Reusable layouts, interactive components
│   │   │   └── visuals/        # Three.js 3D spheres, social network graphs, star cursors
│   │   ├── context/            # AuthContext for global user states
│   │   ├── lib/                # API client configuration and page routing config
│   │   ├── styles/             # Modular dashboard and general stylesheet sheets
│   │   └── views/              # View pages (Recon Dashboards, Profile, Login/Register)
│   ├── .env.example            # Next.js environment configuration template
│   └── package.json            # Frontend Next.js dependencies & scripts
```

---

## 🐍 Python Dependencies Notice
> [!NOTE]
> **No Python installation or `requirements.txt` is required.** 
> All scrapers (GitHub, Reddit, X, Pinterest, Chess, Instagram) and reverse image processes are implemented in native JavaScript (`.js`) running inside Node.js threads. This drastically simplifies the setup process by avoiding dependencies on Python virtual environments (`venv`) or `pip`.

---

## ⚙️ Environment Configuration

You must create and populate a `.env` file in the **Backend** folder and (optionally) a `.env.local` file in the **Frontend** folder.

### Backend Configuration (`Backend/.env`)
Copy `Backend/.env.example` to `Backend/.env` and fill out your variables:
```env
# MongoDB Atlas or local connection URI
MONGO_URI=mongodb://your_username:your_password@cluster.mongodb.net/shadowmap

# Port for Backend Express server
PORT=5000

# JSON Web Token Secret
JWT_SECRET=your_jwt_secret_key_here

# Intelbase API Key (obtained from intelbase.is)
INTELBASE_API_KEY=your_intelbase_api_key_here

# Optional: Google Apps Script API endpoints for forwarding contact messages
GOOGLE_SCRIPT_URL=https://script.google.com/...
GOOGLE_SCRIPT_API_KEY=gs_...

# Allowed origins for CORS (comma-separated URLs)
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
CORS_ALLOW_ALL=true
NODE_ENV=development
```

### Frontend Configuration (`Frontend/.env.local`)
Copy `Frontend/.env.example` to `Frontend/.env.local`:
```env
# Backend API Base URL (defaults to http://localhost:5000 if not specified)
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

---

## 🚀 Setup and Launch

Follow these steps to run the application locally:

### Prerequisites
* **Node.js** (v18.x or later recommended)
* **MongoDB** (A running local MongoDB instance or a MongoDB Atlas cloud URI)

### Step 1: Run the Backend
1. Open a terminal and navigate to the backend directory:
   ```bash
   cd Backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up the `.env` file using the guidelines in [Environment Configuration](#backend-configuration-backendenv).
4. Run the backend server in development mode:
   ```bash
   npm run dev
   ```
   *The console will output the detected CPU cores, how many threads were allocated to the worker pool, and confirm the database connection state.*

---

### Step 2: Run the Frontend
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd Frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your web browser to explore ShadowMap!

---

## 🔒 Security Practices & Warnings

* **Do not push `.env` to Git:** The root `.gitignore` is pre-configured to ignore all environment files (`.env`, `.env.local`, etc.). Under no circumstances should you upload your actual Mongo URI, Intelbase API keys, or JWT secrets.
* **CORS Settings:** In production environments, set `CORS_ALLOW_ALL=false` and list your exact frontend domains inside `ALLOWED_ORIGINS`.
* **Rate Limits:** Configure IP rate limiting inside the backend controllers if launching to public servers.
