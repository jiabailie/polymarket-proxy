# polymarket-proxy

A full-stack trading platform for Polymarket built with **Go** (backend) + **React + TypeScript** (frontend).

## Architecture

```
polymarket-proxy/
├── backend/                    # Go server
│   ├── cmd/server/main.go      # Entry point
│   ├── internal/
│   │   ├── api/handlers.go     # REST endpoints
│   │   ├── models/models.go    # Data types
│   │   ├── polymarket/client.go # CLOB API client
│   │   └── ws/hub.go           # WebSocket server
│   ├── go.mod
│   └── .env.example
└── frontend/                   # React app
    ├── src/
    │   ├── components/
    │   │   ├── markets/        # Market browser
    │   │   ├── orderbook/      # Live order book
    │   │   ├── trading/        # Order entry
    │   │   └── portfolio/      # Orders & trades
    │   ├── hooks/useWebSocket  # WS live data
    │   ├── services/api.ts     # REST calls
    │   ├── store.ts            # Zustand state
    │   └── styles.css
    └── vite.config.ts
```

## Quick Start

### Prerequisites

- Go 1.21+
- Node.js 18+ and npm

### 1. Start the backend

Open a terminal in the project root and run:

```bash
cd backend
go mod tidy

# Optional for trading features only
cp .env.example .env
# Edit .env with your Polymarket API keys if you want to place/cancel orders

go run cmd/server/main.go
```

The backend listens on:

- `http://localhost:8080`
- Health check: `http://localhost:8080/health`

If you only want to browse markets and view order book data, you can run without API credentials. Credentials are only needed for authenticated trading endpoints.

### 2. Start the frontend

Open a second terminal in the project root and run:

```bash
cd frontend
npm install
npm run dev
```

The frontend dev server runs on:

- `http://localhost:3000`

The frontend proxies API and WebSocket traffic to the backend on port `8080`, so the backend must be running first.

### 3. Open the application

After both services are running, open:

- Main app: `http://localhost:3000`
- Backend health check: `http://localhost:8080/health`

### 4. What to check in the UI

On `http://localhost:3000`, verify:

1. The **Markets** tab loads a list of markets.
2. Clicking a market opens the **Trading** tab.
3. The **Order Book** panel shows bid/ask data for the selected token.
4. The **Portfolio** tab opens without crashing.

Notes:

- Market browsing, spread data, and order book viewing should work without credentials.
- Placing orders, cancelling orders, and loading private portfolio data require valid Polymarket API credentials in `backend/.env`.

---

## Getting Polymarket Credentials

### For reading data (public endpoints)
No credentials needed! Markets, order books, and prices are all public.

### For trading (order signing)
1. Go to [polymarket.com](https://polymarket.com) and connect your wallet
2. Visit your profile → **API Keys** to generate:
   - `POLY_API_KEY`
   - `POLY_API_SECRET`  
   - `POLY_PASSPHRASE`
3. Your wallet's **private key** (`POLY_PRIVATE_KEY`) is needed to sign orders — **never share this!**

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/markets` | List markets (`?limit=20&offset=0&q=keyword`) |
| GET | `/api/v1/markets/:conditionID` | Single market |
| GET | `/api/v1/orderbook/:tokenID` | Full order book |
| GET | `/api/v1/spread/:tokenID` | Best bid/ask/spread |
| GET | `/api/v1/price/:tokenID` | Last traded price |
| GET | `/api/v1/orders` | Open orders (auth) |
| POST | `/api/v1/orders` | Place order (auth) |
| DELETE | `/api/v1/orders/:orderID` | Cancel order (auth) |
| GET | `/api/v1/trades` | Trade history (auth) |
| WS | `/ws` | Real-time spread updates |

### Place Order — POST `/api/v1/orders`

```json
{
  "token_id": "0x...",
  "side": "BUY",
  "type": "LIMIT",
  "price": 0.55,
  "size": 100
}
```

### WebSocket — Subscribe to token

```json
{ "action": "subscribe", "token_id": "0x..." }
```

Receives: `{ "type": "spread_update", "payload": { "token_id": "...", "best_bid": 0.54, "best_ask": 0.56, "spread": 0.02, ... } }`

---

## Features

- 📊 **Live Order Book** — real-time depth with visual bars, auto-polls every 3s
- 💹 **Spread Tracker** — best bid/ask/mid/spread for any token  
- 🏪 **Market Browser** — browse/search 1000s of Polymarket prediction markets
- ⚡ **Order Entry** — limit & market orders with EIP-712 signing
- 📁 **Portfolio** — open orders + trade history, cancel from UI
- 🔌 **WebSocket** — Go hub streams spread updates to all connected clients

---

## Tech Stack

- **Backend**: Go 1.21, Gin, Gorilla WebSocket, go-ethereum (EIP-712 signing)
- **Frontend**: React 18, TypeScript, Vite, Zustand, Recharts, Axios

---

## Security Notes

- Never commit your `.env` file (it's in `.gitignore`)
- The private key signs orders locally in the Go backend — it never leaves your server
- Run behind a reverse proxy (nginx/caddy) in production with HTTPS
