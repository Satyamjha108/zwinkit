# Zwinkit — Blinkit + Zomato + Print-on-Demand for Sandip University, Nashik

An **Essentials of Entrepreneurship (EE)** venture prototype built specifically for the **250+ acre Sandip University, Nashik (Mahiravani)** campus—featuring a **Glassmorphism UI** (Light & Dark Glass) and **separate Student and Shopkeeper applications**.

## Live Links (Public)
- **Campus Pitch Website:** https://zwinkit-sandip.netlify.app/
- **Student App (Installable PWA):** https://zwinkit-sandip.netlify.app/app.html
- **Shopkeeper & Runner Console:** https://zwinkit-sandip.netlify.app/shopkeeper.html
- **Student Android APK:** https://zwinkit-sandip.netlify.app/downloads/zwinkit-student.apk (`public/downloads/zwinkit-student.apk`)
- **Shopkeeper Android APK:** https://zwinkit-sandip.netlify.app/downloads/zwinkit-shopkeeper.apk (`public/downloads/zwinkit-shopkeeper.apk`)

## Architecture (Separated Apps)
1. **Campus Website (`public/index.html`):** Problem-solution pitch, interactive Sandip University Mahiravani delivery grid map, and EE Business Blueprint.
2. **Student App (`public/app.html`):** Standalone mobile-first & desktop PWA for ordering campus canteen food, 12-minute hostel essentials (pens, snacks, cold drinks), and Print & Xerox uploads (Self-Pickup or Hostel Delivery).
3. **Shopkeeper & Runner App (`public/shopkeeper.html`):** Separate partner terminal with shop selector, live KPI strip, 5-order concurrent rush simulator, ticket status progression, and print file download.

*(When running locally via Node/Express, `store.js` uses `/api/*` REST endpoints with Multer file upload persistence. When hosted live on Netlify, it seamlessly syncs across Student & Shopkeeper browser tabs via `localStorage` + `BroadcastChannel`.)*

## Running Locally
```bash
npm install
npm start
```
Open:
- Website: `http://localhost:3456/`
- Student App: `http://localhost:3456/app`
- Shopkeeper Portal: `http://localhost:3456/shopkeeper`
