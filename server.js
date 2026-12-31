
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
        {
          onConflict: "telegram_id"
        }
      )
      .select("telegram_id, username, first_name, coins")
      .single();

    if (error) throw error;

    console.log("USER REGISTERED:", user.id);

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
// BALANCE REFRESH API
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
      console.log("POSTBACK ERROR: Wrong secret");
      return res.sendStatus(403);
    }

    if (reward_event_type !== "valued") {
      console.log("POSTBACK IGNORED: Not valued");
      return res.sendStatus(200);
    }

    if (event_type !== "impression") {
      console.log("POSTBACK IGNORED: Not impression");
      return res.sendStatus(200);
    }

    if (String(zone_id) !== "12603045") {
      console.log("POSTBACK ERROR: Wrong zone");
      return res.sendStatus(400);
    }

    if (
      typeof ymid !== "string" ||
      !/^[A-Za-z0-9_.-]{1,150}$/.test(ymid) ||
      typeof telegram_id !== "string" ||
      !/^[0-9]{1,20}$/.test(telegram_id)
    ) {
      console.log("POSTBACK ERROR: Invalid ID");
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
});
