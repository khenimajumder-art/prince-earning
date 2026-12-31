
const tg = window.Telegram?.WebApp;

const notice = document.getElementById("notice");
const coinBalance = document.getElementById("coinBalance");

let currentUser = null;
let balanceRefreshTimer = null;

if (tg) {
  tg.ready();
  tg.expand();
}

// ==================================
// REFRESH COIN BALANCE
// ==================================

async function refreshBalance() {
  if (!tg?.initData) return false;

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
      throw new Error(result.message || "Balance refresh failed");
    }

    currentUser = result.user;
    coinBalance.textContent = currentUser.coins ?? 0;

    return true;

  } catch (error) {
    console.error("Balance refresh error:", error);
    return false;
  }
}

// ==================================
// AUTO CHECK AFTER AD
// ==================================

function startBalanceRefresh() {
  if (balanceRefreshTimer) {
    clearInterval(balanceRefreshTimer);
  }

  let attempts = 0;

  balanceRefreshTimer = setInterval(async () => {
    attempts++;

    const success = await refreshBalance();

    if (success) {
      notice.textContent =
        "আপনার Coin Balance আপডেট হয়েছে: " +
        (currentUser.coins ?? 0);
    }

    if (attempts >= 12) {
      clearInterval(balanceRefreshTimer);
      balanceRefreshTimer = null;
    }

  }, 5000);
}

// ==================================
// USER REGISTRATION
// ==================================

async function registerUser() {
  if (!tg) {
    notice.textContent = "Telegram SDK Missing";
    return;
  }

  if (!tg.initData) {
    notice.textContent = "Telegram Data Missing";
    return;
  }

  notice.textContent = "আপনার অ্যাকাউন্ট তৈরি হচ্ছে...";

  const success = await refreshBalance();

  if (success) {
    notice.textContent =
      "স্বাগতম " + (currentUser.first_name || "User") +
      "! আপনার অ্যাকাউন্ট প্রস্তুত।";
  } else {
    notice.textContent = "অ্যাকাউন্ট তৈরি হয়নি। আবার চেষ্টা করুন।";
  }
}

// ==================================
// WATCH ADS
// ==================================

document.getElementById("watchAd").addEventListener("click", async () => {

  if (!currentUser) {
    notice.textContent = "আগে আপনার অ্যাকাউন্ট তৈরি করুন।";
    return;
  }

  if (typeof window.show_12603045 !== "function") {
    notice.textContent = "বিজ্ঞাপন এখনো প্রস্তুত হয়নি।";
    return;
  }

  notice.textContent = "বিজ্ঞাপন লোড হচ্ছে...";

  try {
    const result = await window.show_12603045({
      ymid: "watch_" + Date.now(),
      requestVar: "watch_ad"
    });

    if (result?.reward_event_type === "valued") {
      notice.textContent = "বিজ্ঞাপন সম্পন্ন। Coin যাচাই হচ্ছে...";
    } else {
      notice.textContent = "রিওয়ার্ড এখনো নিশ্চিত হয়নি।";
    }

    startBalanceRefresh();

  } catch (error) {
    console.error("Ad error:", error);
    notice.textContent = "বিজ্ঞাপন দেখানো যায়নি।";
  }
});

// ==================================
// WITHDRAW
// ==================================

document.getElementById("withdraw").addEventListener("click", () => {
  notice.textContent = "Withdrawal system coming soon!";
});

// ==================================
// START
// ==================================

registerUser();
