# AgriTech — MERN full-stack agriculture marketplace

A development/demo project based on the supplied React 18 + Vite 5 starter. It uses MongoDB, Express, React, Node, JWT, Mongoose, Axios and Tailwind CSS. INR is the display currency, and orders are placed without online payment.

## 1. Install prerequisites

- Node.js 22 LTS (or a compatible Node.js version) and npm: https://nodejs.org/
- VS Code: https://code.visualstudio.com/
- MongoDB Community Server: https://www.mongodb.com/try/download/community (install and start the MongoDB service), OR create a MongoDB Atlas database at https://www.mongodb.com/atlas.
- Optional MongoDB Compass for inspecting collections.

In VS Code, open the extracted **AgriTech** directory (not just frontend). Open Terminal > New Terminal. Commands below assume Windows PowerShell. For macOS/Linux replace `Copy-Item .env.example .env` with `cp .env.example .env`.

## 2. Start the backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Open `backend/.env` and configure:

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/agritech
JWT_SECRET=YOUR_GENERATED_RANDOM_SECRET
CLIENT_URL=http://localhost:5173
ADMIN_EMAIL=admin@agritech.local
ADMIN_PASSWORD=YOUR_OWN_STRONG_ADMIN_PASSWORD
```

Generate a random JWT secret in your terminal with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the printed value into JWT_SECRET. Choose your own admin password (at least 12 characters). Never commit `.env` or share the secret. For Atlas, replace MONGO_URI with the actual Atlas connection string including a database name (`agritech`); create a database user and allow your IP address in Atlas. URL-encode special characters in the database password. Local MongoDB must be running before these commands.

```powershell
npm run seed:admin
npm run dev
```

The seed creates an administrator once; running it again does not change the password. Do not register as admin through the UI. Backend should print `AgriTech API running on port 5000`. Visit http://localhost:5000/api/health in a browser; expected response: `{"status":"ok"}`.

## 3. Start the frontend

Open a **second terminal** rooted at AgriTech, leaving backend running:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open http://localhost:5173. Frontend .env sets `VITE_API_URL=http://localhost:5000/api`. Restart Vite after changing env values. If you change the Vite port, update CLIENT_URL on backend and restart backend. If PowerShell blocks npm.ps1, use `npm.cmd` in place of `npm` or switch VS Code terminal to Command Prompt (use `copy .env.example .env` there).

## 4. Project files

```
AgriTech/
  README.md
  .gitignore
  backend/
    .env.example
    package.json
    src/
      models.js       # seven MongoDB schemas
      auth.js         # JWT, roles, ownership checks
      server.js       # Express routes, validation, database connection
      seed.js         # administrator creation
    tests/smoke.mjs   # optional API integration checks
  frontend/
    .env.example
    package.json
    index.html
    vite.config.js
    tailwind.config.js
    postcss.config.js
    src/
      main.jsx        # React entry point and browser router
      api.js          # Axios, auth header, errors
      App.jsx         # all page and reusable UI components
      styles.css      # responsive styling
```

### Database collections

| Collection | Purpose |
|---|---|
| users | Roles, account status, agricultural profiles and hashed passwords |
| products | Farmer listings, photos, stock, prices and deal expiry |
| orders | Buyer/farmer, product snapshot, quantities, totals and status |
| lands | Owner, location, acreage, monthly rent and leasing availability |
| leases | Lease requests, duration and decision |
| messages | Direct messages between accounts |
| complaints | Support issue, status and administrator reply |

### Main REST APIs

All routes use `/api` prefix. Private routes require `Authorization: Bearer <JWT>`.

| Method | Route | Purpose |
|---|---|---|
| POST | /auth/register, /auth/login | Register/login |
| GET, PATCH | /auth/me | Read/update profile |
| GET | /products | Public marketplace |
| GET | /products/mine | Farmer inventory |
| POST | /products | Create product |
| PATCH, DELETE | /products/:id | Update/unlist product |
| GET, POST | /orders | List own orders/admin all; place order (buyer) |
| PATCH | /orders/:id | Allowed status transition |
| GET | /lands | Public lease marketplace |
| GET | /lands/mine | Own land listings |
| POST | /lands | Add land |
| PATCH, DELETE | /lands/:id | Edit/unlist land |
| GET, POST | /leases | Read requests; farmer submits request |
| PATCH | /leases/:id | Approve/reject/withdraw |
| GET | /contacts | Active registered users (limited profile fields) |
| GET, POST | /messages | Read/send messages |
| GET, POST | /complaints | Read/submit complaint |
| PATCH | /complaints/:id | Admin responds |
| GET | /admin/users, /admin/products, /admin/lands | Admin lists |
| PATCH | /admin/users/:id | Enable/disable account |
| PATCH | /admin/products/:id, /admin/lands/:id | Hide/show listing |

## 5. Test the project in order

Use distinct emails for each account. Log out between roles, or use separate browser profiles.

1. Register a farmer. Open Profile to add farm name, phone and location. Dashboard > Products > Add product. Example: Tomatoes, Vegetables, ₹50/kg, 20 kg, deal daily ₹40/kg. Add optional photo and check surplus if desired. Save.
2. Register a customer. Marketplace > Tomatoes > Place order. Enter 3 kg and delivery address. Expected total ₹120 while deal is active. Dashboard shows pending order.
3. Log in as farmer. Dashboard > Orders. Confirm, ship, deliver the order. Customer dashboard should reflect status. Stock should be 17 kg. A pending order cancelled by buyer should restore stock.
4. Register a business buyer. Place a separate bulk order (quantity within stock). Both buyer types use the same order flow.
5. Register a landowner. Dashboard > My land > Add land. Example: 3 acres, Visakhapatnam, ₹8,000 per month.
6. Log in as farmer. Land leasing > Request lease > enter 6 months. Landowner logs in and approves via Dashboard > Leases. Farmer sees approved request and land no longer appears in the public listings. Only one approval per listing is allowed.
7. Send a message through marketplace or Messages. Log in as recipient and refresh Messages to see and reply.
8. Submit a complaint as customer. Log in with seeded admin credentials and open Complaints. Respond and set resolved. Customer sees the response.
9. Admin Dashboard: inspect users, products, land, orders and leases. Hide/show listings and disable/enable a non-admin test account. Disabled users cannot use protected APIs.

Optional smoke test: with backend running and admin seeded, open a terminal inside backend and run `npm run test:smoke`. **Use a disposable development DB**: it creates test records and leaves them in the database. The script checks auth, role enforcement, stock, deal pricing, cancellation, order progression, land approval, messages, complaints and admin moderation. It requires the environment file with the actual seeded admin credentials.

Build the frontend for deployment with `npm run build` from frontend. Output: `frontend/dist/`. For production hosting configure SPA fallback for React Router.

## 6. Design choices and known limitations

- This is a complete source-code MVP for the requested workflows, not a production-ready commercial marketplace. Products are single-item orders; no cart, online payment, invoicing, shipping integration or contract/payment management for land leases.
- Daily deals last 24 hours, weekly deals 7 days; expiry is checked when viewing/ordering. The farmer can restart a deal. INR and per-unit pricing were selected as defaults.
- An approved land listing remains leased indefinitely; lease duration is recorded but no automatic renewal, expiry or relisting is implemented.
- Uploaded images are stored as data URLs in MongoDB (max 2 MB file); external HTTP(S) image URLs are also supported. Use object storage, thumbnails and pagination before production.
- Messaging is inbox/outbox with manual refresh; no real-time WebSocket delivery or email/SMS notifications.
- Single MongoDB writes are atomic for stock reservation and lease locks; multi-document updates use compensating operations. A process or database failure between writes can leave inconsistent records. Use MongoDB replica-set transactions, idempotency, auditing and reconciliation before production.
- Authentication uses a one-day JWT in local storage; production requires HTTPS, robust session handling, rate limits, password reset, email verification, stronger validation and security testing.
- npm packages are not bundled. Dependency installation and live MongoDB/browser integration could not be verified in the creation environment because npm registry DNS was unavailable and no MongoDB server was installed. Source syntax was checked separately. Run the above tests on your machine before submission.

## 7. Common setup errors

- `npm is not recognized`: install Node.js and reopen VS Code.
- `ECONNREFUSED 127.0.0.1:27017`: start local MongoDB, or set an Atlas URI.
- `JWT_SECRET ...`: copy .env.example to .env and replace the placeholder with a random secret.
- `Network Error`: ensure the backend is running on port 5000 and frontend URL/CORS match.
- `EADDRINUSE`: close the existing process or use another port and update the corresponding .env/configuration.
- `ENOENT package.json`: change directory to backend or frontend before running npm.
