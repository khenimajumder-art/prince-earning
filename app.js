
const tg = window.Telegram?.WebApp;
console.log("Telegram WebApp:", window.Telegram?.WebApp);
console.log("Telegram initData:", window.Telegram?.WebApp?.initData);
const notice = document.getElementById("notice");
const coinBalance = document.getElementById("coinBalance");

let currentUser = null;

// Telegram Mini App
if (tg) {
  tg.ready();
  tg.expand();
}

// Register user
async function registerUser() {
  if (!tg || !tg.initData) {
    notice.textContent = "Telegram থেকে অ্যাপটি খুলুন।";
    return;
  }

  notice.textContent = "আপনার অ্যাকাউন্ট তৈরি হচ্ছে...";

  try {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        initData: tg.initData
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Registration failed");
    }

    currentUser = result.user;

    coinBalance.textContent = currentUser.coins ?? 0;

    notice.textContent =
      "স্বাগতম " + (currentUser.first_name || "User") +
      "! আপনার অ্যাকাউন্ট প্রস্তুত।";

  } catch (error) {
    console.error(error);
    notice.textContent = "অ্যাকাউন্ট তৈরি হয়নি। আবার চেষ্টা করুন।";
  }
}

// Watch Ads
document.getElementById("watchAd").addEventListener("click", async () => {
  if (!currentUser) {
    notice.textContent = "আগে আপনার অ্যাকাউন্ট তৈরি করুন।";
    return;
  }

  if (typeof window.show_12603045 !== "function") {
    notice.textContent = "বিজ্ঞাপন এখনো প্রস্তুত হয়নি। আবার চেষ্টা করুন।";
    return;
  }

  notice.textContent = "বিজ্ঞাপন লোড হচ্ছে...";

  try {
    const result = await window.show_12603045({
      ymid: "watch_" + Date.now(),
      requestVar: "watch_ad"
    });

    if (result?.reward_event_type === "valued") {
      notice.textContent = "বিজ্ঞাপন সম্পন্ন। রিওয়ার্ড যাচাই হচ্ছে।";
    } else {
      notice.textContent = "রিওয়ার্ড এখনো নিশ্চিত হয়নি।";
    }

  } catch (error) {
    notice.textContent = "বিজ্ঞাপন দেখানো যায়নি। আবার চেষ্টা করুন।";
  }
});

// Withdraw
document.getElementById("withdraw").addEventListener("click", () => {
  notice.textContent = "Withdrawal system coming soon!";
});

// Start registration
registerUser();
