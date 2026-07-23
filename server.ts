import express from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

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
  const PORT = 3000;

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

      // Call Swap V2 user balance as connection test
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

      // Parse balance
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

  // 2. Get BingX User Account Balance
  app.post("/api/bingx/balance", async (req, res) => {
    try {
      const apiKey = req.body.apiKey || process.env.BINGX_API_KEY;
      const apiSecret = req.body.apiSecret || process.env.BINGX_API_SECRET;
      const env = req.body.env || process.env.BINGX_ENV || "vst";

      if (!apiKey || !apiSecret) {
        return res.status(400).json({
          error: "Thiếu BingX API Key hoặc Secret.",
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
          error: result.msg || `Lỗi BingX (code ${result.code})`,
        });
      }

      let balance = 0;
      let availableMargin = 0;
      let usedMargin = 0;
      let unrealizedProfit = 0;

      const data = result.data;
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

      return res.json({
        balance,
        availableMargin,
        usedMargin,
        unrealizedProfit,
        currency: "USDT",
        env,
      });
    } catch (error: any) {
      console.error("BingX Balance Error:", error);
      return res.status(500).json({ error: error.message });
    }
  });

  // 3. Get BingX Active Open Positions
  app.post("/api/bingx/positions", async (req, res) => {
    try {
      const apiKey = req.body.apiKey || process.env.BINGX_API_KEY;
      const apiSecret = req.body.apiSecret || process.env.BINGX_API_SECRET;
      const env = req.body.env || process.env.BINGX_ENV || "vst";

      if (!apiKey || !apiSecret) {
        return res.status(400).json({ error: "Thiếu BingX API Key hoặc Secret." });
      }

      const result = await fetchBingXApi(
        "/openApi/swap/v2/user/positions",
        "GET",
        {},
        apiKey,
        apiSecret,
        env
      );

      if (result.code !== 0 && result.code !== "0") {
        return res.status(400).json({ error: result.msg || "Lỗi tải vị thế từ BingX" });
      }

      const rawPositions = Array.isArray(result.data) ? result.data : [];
      const positions = rawPositions
        .filter((p: any) => parseFloat(p.positionAmt || "0") !== 0)
        .map((p: any) => ({
          symbol: (p.symbol || "").replace("-USDT", "").replace("USDT", ""),
          fullSymbol: p.symbol,
          positionSide: (p.positionSide || "LONG").toUpperCase(),
          positionAmt: Math.abs(parseFloat(p.positionAmt || "0")),
          entryPrice: parseFloat(p.avgPrice || p.entryPrice || "0"),
          markPrice: parseFloat(p.markPrice || "0"),
          unrealizedProfit: parseFloat(p.unrealizedProfit || "0"),
          leverage: parseInt(p.leverage || "1", 10),
          margin: parseFloat(p.margin || "0"),
          liquidationPrice: parseFloat(p.liquidationPrice || "0"),
        }));

      return res.json({ positions, rawCount: rawPositions.length });
    } catch (error: any) {
      console.error("BingX Positions Error:", error);
      return res.status(500).json({ error: error.message });
    }
  });

  // 4. Get BingX Order / Trade History (for auto-syncing into journal)
  app.post("/api/bingx/orders", async (req, res) => {
    try {
      const apiKey = req.body.apiKey || process.env.BINGX_API_KEY;
      const apiSecret = req.body.apiSecret || process.env.BINGX_API_SECRET;
      const env = req.body.env || process.env.BINGX_ENV || "vst";
      const symbol = req.body.symbol || "BTC-USDT";

      if (!apiKey || !apiSecret) {
        return res.status(400).json({ error: "Thiếu BingX API Key hoặc Secret." });
      }

      const result = await fetchBingXApi(
        "/openApi/swap/v2/trade/allOrders",
        "GET",
        { symbol, limit: 20 },
        apiKey,
        apiSecret,
        env
      );

      if (result.code !== 0 && result.code !== "0") {
        return res.status(400).json({ error: result.msg || "Lỗi tải lịch sử lệnh từ BingX" });
      }

      const ordersData = Array.isArray(result.data?.orders)
        ? result.data.orders
        : Array.isArray(result.data)
        ? result.data
        : [];

      const orders = ordersData.map((o: any) => ({
        orderId: String(o.orderId),
        symbol: (o.symbol || "").replace("-USDT", ""),
        side: o.side,
        positionSide: o.positionSide || (o.side === "BUY" ? "LONG" : "SHORT"),
        price: parseFloat(o.price || "0"),
        avgPrice: parseFloat(o.avgPrice || o.price || "0"),
        executedQty: parseFloat(o.executedQty || o.origQty || "0"),
        profit: parseFloat(o.profit || o.realizedProfit || "0"),
        status: o.status,
        time: o.time || o.updateTime || Date.now(),
      }));

      return res.json({ orders });
    } catch (error: any) {
      console.error("BingX Orders Error:", error);
      return res.status(500).json({ error: error.message });
    }
  });

  // 5. Get BingX Tickers (Live market price data)
  app.get("/api/bingx/tickers", async (_req, res) => {
    try {
      // Tickers endpoint is public on BingX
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

        return res.json({ tickers: filtered });
      }

      // Fallback mock prices if BingX endpoint is temporarily throttled
      return res.json({
        tickers: [
          { symbol: "BTC", lastPrice: 66420.5, highPrice: 67100, lowPrice: 65800, priceChangePercent: 1.45, volume: 45200 },
          { symbol: "ETH", lastPrice: 3480.2, highPrice: 3550, lowPrice: 3410, priceChangePercent: -0.82, volume: 18200 },
          { symbol: "SOL", lastPrice: 168.45, highPrice: 172, lowPrice: 161.5, priceChangePercent: 3.12, volume: 95000 },
        ],
      });
    } catch (error: any) {
      console.error("BingX Tickers Error:", error);
      return res.json({
        tickers: [
          { symbol: "BTC", lastPrice: 66420.5, highPrice: 67100, lowPrice: 65800, priceChangePercent: 1.45, volume: 45200 },
          { symbol: "ETH", lastPrice: 3480.2, highPrice: 3550, lowPrice: 3410, priceChangePercent: -0.82, volume: 18200 },
          { symbol: "SOL", lastPrice: 168.45, highPrice: 172, lowPrice: 161.5, priceChangePercent: 3.12, volume: 95000 },
        ],
      });
    }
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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

