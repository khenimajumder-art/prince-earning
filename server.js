const express = require("express");
const { createClient } = require("@supabase/supabase-js");

const app = express();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

app.get("/", (req, res) => {
  res.send("PRINCE EARNING Backend is running!");
});

app.get("/health", (req, res) => {
  res.json({ status: "OK" });
});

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

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("PRINCE EARNING Backend running on", PORT);
});
