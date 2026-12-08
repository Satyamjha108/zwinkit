# Zwinkit — Blinkit + Zomato + Print-on-Demand for Sandip University, Nashik

An **Essentials of Entrepreneurship (EE)** venture built for the **250+ acre Sandip University, Nashik (Mahiravani)** campus—featuring a **Glassmorphism UI**, **separate Student & Shopkeeper apps** (Web + Android APKs), and a **Node.js + MongoDB backend**.

## Live Links (Public)
- **Campus Pitch Website:** https://zwinkit-sandip.netlify.app/
- **Student App (Web + PWA):** https://zwinkit-sandip.netlify.app/app.html
- **Shopkeeper & Runner Console:** https://zwinkit-sandip.netlify.app/shopkeeper.html
- **Student Android APK:** https://zwinkit-sandip.netlify.app/downloads/zwinkit-student.apk (`public/downloads/zwinkit-student.apk`)
- **Shopkeeper Android APK:** https://zwinkit-sandip.netlify.app/downloads/zwinkit-shopkeeper.apk (`public/downloads/zwinkit-shopkeeper.apk`)
- **Live Backend Health Check:** https://zwinkit-sandip.netlify.app/api/health

## Backend Stack (Node.js + MongoDB)
- **Local Server (`server.js`):** Node.js + Express + Multer + official `mongodb` driver (`lib/mongo-store.js`), connected to local MongoDB (`mongodb://127.0.0.1:27017/zwinkit`).
- **Cloud Serverless API (`netlify/functions/api.mjs`):** Node.js serverless endpoints under `/api/*` supporting MongoDB Atlas (`MONGODB_URI` env var) and `@netlify/blobs` strong storage by default—so Student and Shopkeeper apps sync live across different phones and browsers.

## Running Locally with MongoDB
```bash
# Start MongoDB (already installed via Homebrew)
brew services start mongodb/brew/mongodb-community

# Install & start Node.js server
npm install
npm start
```
Open:
- Website: `http://localhost:3456/`
- Student App: `http://localhost:3456/app`
- Shopkeeper Portal: `http://localhost:3456/shopkeeper`
- API Health: `http://localhost:3456/api/health`
