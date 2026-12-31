
const tg = window.Telegram?.WebApp;

const notice = document.getElementById("notice");
const coinBalance = document.getElementById("coinBalance");
const watchButton = document.getElementById("watchAd");

let currentUser = null;
let isWatchingAd = false;

if (tg) {
  tg.ready();
  tg.expand();
}

// ==================================
// REGISTER USER
// ==================================

async function registerUser() {
  if (!tg || !tg.initData) {
    notice.textContent = "Telegram থেকে অ্যাপটি খুলুন।";
    return;
  }

  try {
    notice.textContent = "আপনার অ্যাকাউন্ট লোড হচ্ছে...";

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
      "স্বাগতম " +
      (currentUser.first_name || "User") +
      "! আপনার অ্যাকাউন্ট প্রস্তুত।";

  } catch (error) {
    console.error("Registration error:", error);
    notice.textContent = "অ্যাকাউন্ট লোড হয়নি। আবার চেষ্টা করুন।";
  }
}

// ==================================
// REFRESH COIN BALANCE
// ==================================

async function refreshBalance() {
  if (!tg || !tg.initData) return null;

  try {
    const response = await fetch("/api/balance", {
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
      throw new Error(result.message || "Balance failed");
    }

    coinBalance.textContent = result.coins;
    currentUser.coins = result.coins;

    return result.coins;

  } catch (error) {
    console.error("Balance refresh error:", error);
    return null;
  }
}

// ==================================
// WAIT FOR REWARD
// ==================================

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function checkReward(previousCoins) {
  notice.textContent = "রিওয়ার্ড যাচাই হচ্ছে...";

  for (let i = 0; i < 20; i++) {
    await wait(3000);

    const newCoins = await refreshBalance();

    if (
      newCoins !== null &&
      newCoins > previousCoins
    ) {
      notice.textContent = "🎉 অভিনন্দন! ১টি Coin যোগ হয়েছে।";
      return true;
    }
  }

  notice.textContent =
    "রিওয়ার্ড এখনো আসেনি। কিছুক্ষণ পর আবার Balance দেখুন।";

  return false;
}

// ==================================
// WATCH ADS
// ==================================

watchButton.addEventListener("click", async () => {
  if (isWatchingAd) return;

  if (!currentUser) {
    notice.textContent = "আগে আপনার অ্যাকাউন্ট তৈরি করুন।";
    return;
  }

  if (typeof window.show_12603045 !== "function") {
    notice.textContent = "বিজ্ঞাপন এখনো প্রস্তুত হয়নি।";
    return;
  }

  isWatchingAd = true;
  watchButton.disabled = true;

  const previousCoins = Number(currentUser.coins || 0);

  notice.textContent = "বিজ্ঞাপন লোড হচ্ছে...";

  try {
    await window.show_12603045({
      ymid: "watch_" + Date.now(),
      requestVar: "watch_ad"
    });

    await checkReward(previousCoins);

  } catch (error) {
    console.error("Ad error:", error);
    notice.textContent = "বিজ্ঞাপন দেখানো যায়নি। আবার চেষ্টা করুন।";

  } finally {
    isWatchingAd = false;
    watchButton.disabled = false;
  }
});

// ==================================
// WITHDRAW
// ==================================

document.getElementById("withdraw").addEventListener("click", () => {
  notice.textContent = "Withdrawal system coming soon!";
});

// ==================================
// START APP
// ==================================

registerUser();
