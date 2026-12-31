
const express = require("express");
const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");
const { Telegraf } = require("telegraf");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const BOT_TOKEN = process.env.BOT_TOKEN;
const POSTBACK_SECRET = process.env.POSTBACK_SECRET;
const ADMIN_TELEGRAM_ID = process.env.ADMIN_TELEGRAM_ID;

const WEB_APP_URL =
  process.env.WEB_APP_URL ||
  "https://prince-earning.onrender.com";

// ==================================
// TELEGRAM AUTHENTICATION
// ==================================

function verifyTelegramData(initData) {
  if (!BOT_TOKEN || !initData) return null;

  try {
    const params = new URLSearchParams(initData);
    const hash = params.get("hash");

    if (!hash) return null;

    params.delete("hash");

    const dataCheckString = [...params.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join("\n");

    const secretKey = crypto
      .createHmac("sha256", "WebAppData")
      .update(BOT_TOKEN)
      .digest();

    const calculatedHash = crypto
      .createHmac("sha256", secretKey)
      .update(dataCheckString)
      .digest("hex");

    const received = Buffer.from(hash, "hex");
    const calculated = Buffer.from(calculatedHash, "hex");

    if (
      received.length !== calculated.length ||
      !crypto.timingSafeEqual(received, calculated)
    ) {
      return null;
    }

    const authDate = Number(params.get("auth_date"));

    if (
      !Number.isFinite(authDate) ||
      Math.abs(Date.now() / 1000 - authDate) > 86400
    ) {
      return null;
    }

    const user = JSON.parse(params.get("user") || "null");

    if (!user || !user.id) return null;

    return user;

  } catch (error) {
    console.error("Telegram verification error:", error.message);
    return null;
  }
}

function isAdmin(user) {
  return Boolean(
    user &&
    ADMIN_TELEGRAM_ID &&
    String(user.id) === String(ADMIN_TELEGRAM_ID)
  );
}

// ==================================
// HEALTH CHECK
// ==================================

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    app: "PRINCE EARNING"
  });
});

// ==================================
// USER REGISTRATION
// ==================================

app.post("/api/register", async (req, res) => {
  try {
    const user = verifyTelegramData(req.body.initData);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid Telegram authentication"
      });
    }

    const { data, error } = await supabase
      .from("users")
      .upsert(
        {
          telegram_id: user.id,
          username: user.username || null,
          first_name: user.first_name || null
        },
        { onConflict: "telegram_id" }
      )
      .select("telegram_id, username, first_name, coins")
      .single();

    if (error) throw error;

    return res.json({
      success: true,
      user: data
    });

  } catch (error) {
    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
});

// ==================================
// BALANCE API
// ==================================

app.post("/api/balance", async (req, res) => {
  try {
    const user = verifyTelegramData(req.body.initData);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid Telegram authentication"
      });
    }

    const { data, error } = await supabase
      .from("users")
      .select("telegram_id, coins")
      .eq("telegram_id", user.id)
      .single();

    if (error) throw error;

    return res.json({
      success: true,
      coins: data.coins
    });

  } catch (error) {
    console.error("Balance API error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Balance refresh failed"
    });
  }
});

// ==================================
// MONETAG POSTBACK
// ==================================

app.get("/postback", async (req, res) => {
  try {
    const {
      secret,
      ymid,
      telegram_id,
      reward_event_type,
      event_type,
      zone_id
    } = req.query;

    console.log("POSTBACK RECEIVED:", {
      ymid,
      telegram_id,
      reward_event_type,
      event_type,
      zone_id
    });

    if (!POSTBACK_SECRET || secret !== POSTBACK_SECRET) {
      return res.sendStatus(403);
    }

    if (reward_event_type !== "valued") {
      return res.sendStatus(200);
    }

    if (event_type !== "impression") {
      return res.sendStatus(200);
    }

    if (String(zone_id) !== "12603045") {
      return res.sendStatus(400);
    }

    if (
      typeof ymid !== "string" ||
      !/^[A-Za-z0-9_.-]{1,150}$/.test(ymid) ||
      typeof telegram_id !== "string" ||
      !/^[0-9]{1,20}$/.test(telegram_id)
    ) {
      return res.sendStatus(400);
    }

    const { error } = await supabase.rpc("apply_ad_reward", {
      p_ymid: ymid,
      p_telegram_id: telegram_id,
      p_coins: 1
    });

    if (error) {
      console.error("REWARD DATABASE ERROR:", error.message);
      return res.sendStatus(500);
    }

    console.log("REWARD SUCCESS:", telegram_id, ymid);
    return res.sendStatus(200);

  } catch (error) {
    console.error("POSTBACK SERVER ERROR:", error.message);
    return res.sendStatus(500);
  }
});

// ==================================
// USER WITHDRAW REQUEST
// ==================================

app.post("/api/withdraw", async (req, res) => {
  try {
    const user = verifyTelegramData(req.body.initData);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid Telegram authentication"
      });
    }

    const coins = Number(req.body.coins);
    const method = req.body.method;
    const paymentDetails = req.body.payment_details;

    if (!Number.isSafeInteger(coins) || coins < 500) {
      return res.status(400).json({
        success: false,
        message: "Minimum withdrawal is 500 coins"
      });
    }

    const allowedMethods = [
      "bkash",
      "nagad",
      "binance_pay",
      "usdt_trc20"
    ];

    if (!allowedMethods.includes(method)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method"
      });
    }

    if (
      typeof paymentDetails !== "string" ||
      paymentDetails.trim().length < 5 ||
      paymentDetails.trim().length > 200
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment details"
      });
    }

    const { data, error } = await supabase.rpc(
      "request_withdrawal",
      {
        p_telegram_id: user.id,
        p_coins: coins,
        p_method: method,
        p_payment_details: paymentDetails.trim()
      }
    );

    if (error) throw error;

    return res.json({
      success: true,
      request_id: data,
      message: "Withdrawal request submitted"
    });

  } catch (error) {
    console.error("WITHDRAW ERROR:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message || "Withdrawal failed"
    });
  }
});

// ==================================
// USER WITHDRAW HISTORY
// ==================================

app.post("/api/withdraw/history", async (req, res) => {
  try {
    const user = verifyTelegramData(req.body.initData);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid Telegram authentication"
      });
    }

    const { data, error } = await supabase
      .from("withdraw_requests")
      .select("id, coins, method, status, created_at")
      .eq("telegram_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    return res.json({
      success: true,
      requests: data
    });

  } catch (error) {
    console.error("WITHDRAW HISTORY ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load withdrawal history"
    });
  }
});

// ==================================
// ADMIN: VIEW WITHDRAW REQUESTS
// ==================================

app.post("/api/admin/withdrawals", async (req, res) => {
  try {
    const user = verifyTelegramData(req.body.initData);

    if (!isAdmin(user)) {
      return res.status(403).json({
        success: false,
        message: "Admin access denied"
      });
    }

    const { data, error } = await supabase
      .from("withdraw_requests")
      .select(`
        id,
        telegram_id,
        coins,
        method,
        payment_details,
        payout_amount_bdt,
        status,
        created_at
      `)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    return res.json({
      success: true,
      requests: data
    });

  } catch (error) {
    console.error("ADMIN LIST ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load requests"
    });
  }
});

// ==================================
// ADMIN: APPROVE OR REJECT
// ==================================

app.post("/api/admin/withdrawal/process", async (req, res) => {
  try {
    const user = verifyTelegramData(req.body.initData);

    if (!isAdmin(user)) {
      return res.status(403).json({
        success: false,
        message: "Admin access denied"
      });
    }

    const requestId = Number(req.body.request_id);
    const status = req.body.status;

    if (
      !Number.isSafeInteger(requestId) ||
      requestId <= 0 ||
      !["approved", "rejected"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid request"
      });
    }

    const { error } = await supabase.rpc(
      "admin_process_withdrawal",
      {
        p_request_id: requestId,
        p_status: status
      }
    );

    if (error) throw error;

    console.log("ADMIN PROCESSED WITHDRAWAL:", requestId, status);

    return res.json({
      success: true,
      message: "Withdrawal updated"
    });

  } catch (error) {
    console.error("ADMIN PROCESS ERROR:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message || "Could not process request"
    });
  }
});

// ==================================
// TELEGRAM BOT
// ==================================

if (BOT_TOKEN) {
  const bot = new Telegraf(BOT_TOKEN.trim());

  bot.start(async (ctx) => {
    await ctx.reply(
      "👑 Welcome to PRINCE EARNING!\n\nআপনার Earning Journey শুরু করুন।",
      {
        reply_markup: {
          inline_keyboard: [[
            {
              text: "🚀 Open PRINCE EARNING",
              web_app: { url: WEB_APP_URL }
            }
          ]]
        }
      }
    );
  });

  bot.catch((error) => {
    console.error("Telegram error:", error);
  });

  bot.launch()
    .then(() => console.log("PRINCE EARNING BOT STARTED"))
    .catch((error) => {
      console.error("BOT START ERROR:", error.message);
    });

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));

} else {
  console.error("BOT_TOKEN MISSING");
}

// ==================================
// STATIC FILES
// ==================================

app.use(express.static(__dirname));

// ==================================
// START SERVER
// ==================================

app.listen(PORT, "0.0.0.0", () => {
  console.log("PRINCE EARNING SERVER RUNNING:", PORT);

  if (!POSTBACK_SECRET) {
    console.error("WARNING: POSTBACK_SECRET is missing!");
  }

  if (!ADMIN_TELEGRAM_ID) {
    console.error("WARNING: ADMIN_TELEGRAM_ID is missing!");
  }
});
