import express from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { Server } from "socket.io";
import http from "http";

dotenv.config();

// BingX API Helpers
function getBingXBaseUrl(env: string = "vst"): string {
  return env === "live" ? "https://open-api.bingx.com" : "https://open-api-vst.bingx.com";
}

function signBingXQuery(params: Record<string, any>, apiSecret: string): string {
  const timestamp = Date.now();
  const allParams = { ...params, timestamp };

  const sortedKeys = Object.keys(allParams).sort();
  const queryString = sortedKeys
    .map((key) => `${key}=${encodeURIComponent(allParams[key])}`)
    .join("&");

  const signature = crypto
    .createHmac("sha256", apiSecret)
    .update(queryString)
    .digest("hex");

  return `${queryString}&signature=${signature}`;
}

async function fetchBingXApi(
  endpoint: string,
  method: "GET" | "POST",
  params: Record<string, any>,
  apiKey: string,
  apiSecret: string,
  env: string = "vst"
) {
  const baseUrl = getBingXBaseUrl(env);
  const signedQuery = signBingXQuery(params, apiSecret);
  const url = `${baseUrl}${endpoint}?${signedQuery}`;

  const response = await fetch(url, {
    method,
    headers: {
      "X-BX-APIKEY": apiKey,
      "Content-Type": "application/json",
      "User-Agent": "PlanTrade/1.0",
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`BingX HTTP ${response.status}: ${text}`);
  }

  const json = (await response.json()) as any;
  return json;
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: "*" } });

  app.use(express.json());

  // API Routes
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // --- BINGX API ENDPOINTS ---

  // 1. Test BingX API Connection
  app.post("/api/bingx/test", async (req, res) => {
    try {
      const apiKey = req.body.apiKey || process.env.BINGX_API_KEY;
      const apiSecret = req.body.apiSecret || process.env.BINGX_API_SECRET;
      const env = req.body.env || process.env.BINGX_ENV || "vst";

      if (!apiKey || !apiSecret) {
        return res.status(400).json({
          success: false,
          error: "Vui lòng nhập API Key và API Secret của BingX.",
        });
      }

      const result = await fetchBingXApi(
        "/openApi/swap/v2/user/balance",
        "GET",
        {},
        apiKey,
        apiSecret,
        env
      );

      if (result.code !== 0 && result.code !== "0") {
        return res.status(400).json({
          success: false,
          code: result.code,
          msg: result.msg || "Lỗi xác thực từ BingX API",
          error: `BingX Error (${result.code}): ${result.msg || "Không thể xác thực API Key"}`,
        });
      }

      let usdtBalance = 0;
      let availableMargin = 0;
      const data = result.data;
      if (data) {
        if (data.balance) {
          usdtBalance = parseFloat(data.balance.balance || data.balance.equity || "0");
          availableMargin = parseFloat(data.balance.availableMargin || data.balance.balance || "0");
        } else if (Array.isArray(data)) {
          const usdt = data.find((a: any) => a.asset === "USDT" || a.currency === "USDT");
          if (usdt) {
            usdtBalance = parseFloat(usdt.balance || usdt.equity || "0");
            availableMargin = parseFloat(usdt.availableMargin || usdt.free || "0");
          }
        }
      }

      return res.json({
        success: true,
        message: `Kết nối BingX (${env === "live" ? "Real Live" : "VST Demo"}) thành công!`,
        env,
        account: {
          balance: usdtBalance,
          availableMargin,
          currency: "USDT",
        },
      });
    } catch (error: any) {
      console.error("BingX Test Error:", error);
      return res.status(500).json({
        success: false,
        error: error.message || "Lỗi khi kết nối với server BingX.",
      });
    }
  });

      // 2. Fetch Orders History (Sync Orders)
      app.post("/api/bingx/orders", async (req, res) => {
        try {
          const { apiKey, apiSecret, env, symbol } = req.body;
          if (!apiKey || !apiSecret) {
            return res.status(400).json({ error: "Missing API Key or Secret" });
          }

          const params: any = {};
          if (symbol) params.symbol = symbol;
          
          const result = await fetchBingXApi(
            "/openApi/swap/v2/trade/allOrders",
            "GET",
            params,
            apiKey,
            apiSecret,
            env
          );

          if (result.code !== 0 && result.code !== "0") {
            return res.status(400).json({ error: result.msg || "Lỗi khi lấy dữ liệu lệnh" });
          }

          let orders = [];
          if (result.data && Array.isArray(result.data.orders)) {
            orders = result.data.orders;
          } else if (Array.isArray(result.data)) {
            orders = result.data;
          }

          return res.json({ success: true, orders });
        } catch (error: any) {
          console.error("BingX Orders Error:", error);
          return res.status(500).json({ error: error.message || "Lỗi server khi lấy lịch sử lệnh" });
        }
      });
      
      // REST API routes left intact for manual operations if needed...
  
  // ==========================================
  // REALTIME BACKGROUND WORKER VIA SOCKET.IO
  // ==========================================
  
  // Global Ticker Worker (Public Data)
  let globalTickerWorker: NodeJS.Timeout | null = null;
  function startGlobalTickerWorker() {
    if (globalTickerWorker) return;
    globalTickerWorker = setInterval(async () => {
      try {
        if (io.engine.clientsCount === 0) return; // Only fetch if clients are connected
        const url = "https://open-api.bingx.com/openApi/swap/v2/quote/ticker";
        const response = await fetch(url, { headers: { "User-Agent": "PlanTrade/1.0" } });
        const json = (await response.json()) as any;
        if (json.code === 0 && Array.isArray(json.data)) {
          const popularSymbols = ["BTC-USDT", "ETH-USDT", "SOL-USDT", "BNB-USDT", "XRP-USDT"];
          const filtered = json.data
            .filter((t: any) => popularSymbols.includes(t.symbol))
            .map((t: any) => ({
              symbol: t.symbol.replace("-USDT", ""),
              lastPrice: parseFloat(t.lastPrice || "0"),
              highPrice: parseFloat(t.highPrice || "0"),
              lowPrice: parseFloat(t.lowPrice || "0"),
              priceChangePercent: parseFloat(t.priceChangePercent || "0"),
              volume: parseFloat(t.volume || "0"),
            }));
          io.emit("bingx_tickers", { tickers: filtered });
        }
      } catch (e) {
        // Silently ignore ticker fetch errors
      }
    }, 1000);
  }

  startGlobalTickerWorker();

  io.on("connection", (socket) => {
    console.log("Client connected via WebSocket:", socket.id);
    let userWorkerInterval: NodeJS.Timeout | null = null;

    // Start private worker for this socket
    socket.on("start_bingx_worker", (config: { apiKey: string; apiSecret: string; env: string }) => {
      if (!config.apiKey || !config.apiSecret) return;
      console.log(`Starting Private BingX Worker for ${socket.id} (Env: ${config.env})`);
      
      if (userWorkerInterval) clearInterval(userWorkerInterval);

      userWorkerInterval = setInterval(async () => {
        try {
          // Fetch Balance
          const balanceResult = await fetchBingXApi("/openApi/swap/v2/user/balance", "GET", {}, config.apiKey, config.apiSecret, config.env);
          if (balanceResult.code === 0 || balanceResult.code === "0") {
            let balance = 0, availableMargin = 0, usedMargin = 0, unrealizedProfit = 0;
            const data = balanceResult.data;
            if (data) {
              if (data.balance) {
                balance = parseFloat(data.balance.balance || "0");
                availableMargin = parseFloat(data.balance.availableMargin || "0");
                usedMargin = parseFloat(data.balance.usedMargin || "0");
                unrealizedProfit = parseFloat(data.balance.unrealizedProfit || "0");
              } else if (Array.isArray(data)) {
                const usdt = data.find((a: any) => a.asset === "USDT" || a.currency === "USDT");
                if (usdt) {
                  balance = parseFloat(usdt.balance || "0");
                  availableMargin = parseFloat(usdt.availableMargin || "0");
                  usedMargin = parseFloat(usdt.usedMargin || "0");
                  unrealizedProfit = parseFloat(usdt.unrealizedProfit || "0");
                }
              }
            }
            socket.emit("bingx_balance", { balance, availableMargin, usedMargin, unrealizedProfit });
          }

          // Fetch Positions
          const posResult = await fetchBingXApi("/openApi/swap/v2/user/positions", "GET", {}, config.apiKey, config.apiSecret, config.env);
          if (posResult.code === 0 || posResult.code === "0") {
            let rawPositions = [];
            if (Array.isArray(posResult.data)) {
              rawPositions = posResult.data;
            } else if (posResult.data && Array.isArray(posResult.data.positions)) {
              rawPositions = posResult.data.positions;
            }

            const positions = rawPositions
              .filter((p: any) => parseFloat(p.positionAmt || p.volume || "0") !== 0)
              .map((p: any) => ({
                symbol: (p.symbol || "").replace("-USDT", "").replace("USDT", ""),
                fullSymbol: p.symbol,
                positionSide: (p.positionSide || "LONG").toUpperCase(),
                positionAmt: Math.abs(parseFloat(p.positionAmt || p.volume || "0")),
                entryPrice: parseFloat(p.avgPrice || p.entryPrice || p.price || "0"),
                markPrice: parseFloat(p.markPrice || "0"),
                unrealizedProfit: parseFloat(p.unrealizedProfit || "0"),
                leverage: parseInt(p.leverage || "1", 10),
                margin: parseFloat(p.margin || p.initialMargin || p.positionInitialMargin || p.isolatedMargin || "0"),
                liquidationPrice: parseFloat(p.liquidationPrice || "0"),
              }));
            socket.emit("bingx_positions", { positions });
          } else {
            console.error("BingX fetch positions error:", posResult);
            socket.emit("bingx_error", { message: `Lỗi lấy vị thế: ${posResult.msg || JSON.stringify(posResult)}` });
          }
        } catch (e: any) {
          socket.emit("bingx_error", { message: e.message });
        }
      }, 2000); // 2 second interval for private data polling
    });

    socket.on("stop_bingx_worker", () => {
      console.log(`Stopping Private BingX Worker for ${socket.id}`);
      if (userWorkerInterval) clearInterval(userWorkerInterval);
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
      if (userWorkerInterval) clearInterval(userWorkerInterval);
    });
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = process.env.PORT || 5173;

  server.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
