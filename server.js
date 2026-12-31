
const express = require("express");
const { createClient } = require("@supabase/supabase-js");
const { Telegraf } = require("telegraf");

const app = express();

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/index.html");
});

app.get("/health", (req, res) => {
  res.json({ status: "OK", app: "PRINCE EARNING" });
});

if (
  process.env.SUPABASE_URL &&
  process.env.SUPABASE_SERVICE_ROLE_KEY
) {
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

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

      if (!process.env.POSTBACK_SECRET ||
          secret !== process.env.POSTBACK_SECRET) {
        return res.sendStatus(403);
      }

      if (
        reward_event_type !== "valued" ||
        event_type !== "impression" ||
        String(zone_id) !== "12603045" ||
        !ymid ||
        !telegram_id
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

      res.sendStatus(200);
    } catch (error) {
      console.error(error);
      res.sendStatus(500);
    }
  });
}

app.use(express.static(__dirname));

if (process.env.BOT_TOKEN) {
  const bot = new Telegraf(process.env.BOT_TOKEN.trim());

  bot.start(async (ctx) => {
    await ctx.reply(
      "👑 Welcome to PRINCE EARNING!\n\nআপনার Earning Journey শুরু করুন।",
      {
        reply_markup: {
          inline_keyboard: [[
            {
              text: "🚀 Open PRINCE EARNING",
              web_app: {
                url: process.env.WEB_APP_URL ||
                  "https://prince-earning.onrender.com"
              }
            }
          ]]
        }
      }
    );
  });

  bot.catch((err) => {
    console.error("Telegram error:", err);
  });

  bot.launch()
    .then(() => console.log("PRINCE EARNING BOT STARTED"))
    .catch((err) => console.error("BOT START ERROR:", err.message));

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
} else {
  console.error("BOT_TOKEN MISSING");
}

app.listen(PORT, "0.0.0.0", () => {
  console.log("PRINCE EARNING SERVER RUNNING:", PORT);
});
