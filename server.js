
const express = require("express");
const { createClient } = require("@supabase/supabase-js");
const { Telegraf } = require("telegraf");

const app = express();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Mini App URL
const WEB_APP_URL =
  process.env.WEB_APP_URL || "https://prince-earning.onrender.com";

// Telegram Bot
if (process.env.BOT_TOKEN) {
  const bot = new Telegraf(process.env.BOT_TOKEN.trim());

  bot.start(async (ctx) => {
    await ctx.reply(
      "👑 Welcome to PRINCE EARNING!\n\nআপনার Earning Journey শুরু করুন। নিচের বাটনে ক্লিক করুন।",
      {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "🚀 Open PRINCE EARNING",
                web_app: { url: WEB_APP_URL }
              }
            ]
          ]
        }
      }
    );
  });

  bot.catch((err) => {
    console.error("Telegram Bot Error:", err);
  });

  bot.telegram.deleteWebhook()
    .then(() => bot.launch())
    .then(() => console.log("PRINCE EARNING Telegram Bot started!"))
    .catch((err) => console.error("Bot startup error:", err.message));

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
} else {
  console.error("BOT_TOKEN is missing!");
}

// Health Check
app.get("/health", (req, res) => {
  res.json({ status: "OK" });
});

// Ad Reward Postback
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

    if (secret !== process.env.POSTBACK_SECRET) {
      return res.sendStatus(403);
    }

    if (
      reward_event_type !== "valued" ||
      event_type !== "impression" ||
      String(zone_id) !== "12603045" ||
      !ymid ||
      !/^[A-Za-z0-9_.-]{1,150}$/.test(ymid) ||
      !telegram_id ||
      !/^[0-9]{1,20}$/.test(telegram_id)
    ) {
      return res.sendStatus(200);
    }

    const { error } = await supabase.rpc("apply_ad_reward", {
      p_ymid: ymid,
      p_telegram_id: telegram_id,
      p_coins: 1
    });

    if (error) {
      console.error("Reward error:", error.message);
      return res.sendStatus(500);
    }

    return res.sendStatus(200);

  } catch (error) {
    console.error(error);
    return res.sendStatus(500);
  }
});

// Serve Mini App files
app.use(express.static(__dirname));

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("PRINCE EARNING Backend running on", PORT);
});
