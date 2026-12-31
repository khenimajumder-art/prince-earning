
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
// HELPER
// ==================================

async function apiRequest(url, body = {}) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      initData: tg.initData,
      ...body
    })
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Request failed");
  }

  return result;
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
    notice.textContent = "অ্যাকাউন্ট লোড হচ্ছে...";

    const result = await apiRequest("/api/register");

    currentUser = result.user;
    coinBalance.textContent = currentUser.coins ?? 0;

    notice.textContent =
      "স্বাগতম " +
      (currentUser.first_name || "User") +
      "! আপনার অ্যাকাউন্ট প্রস্তুত।";

    await refreshBalance();
    await loadWithdrawHistory();
    await loadAdminRequests(true);

  } catch (error) {
    console.error("Registration error:", error);
    notice.textContent = "অ্যাকাউন্ট লোড হয়নি। আবার চেষ্টা করুন।";
  }
}

// ==================================
// REFRESH BALANCE
// ==================================

async function refreshBalance() {
  try {
    const result = await apiRequest("/api/balance");

    coinBalance.textContent = result.coins;

    if (currentUser) {
      currentUser.coins = result.coins;
    }

    return result.coins;

  } catch (error) {
    console.error("Balance error:", error);
    return null;
  }
}

// ==================================
// WATCH ADS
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
      notice.textContent = "🎉 ১টি Coin যোগ হয়েছে!";
      return true;
    }
  }

  notice.textContent =
    "রিওয়ার্ড এখনো আসেনি। কিছুক্ষণ পর Balance দেখুন।";

  return false;
}

watchButton.addEventListener("click", async () => {
  if (!currentUser) {
    notice.textContent = "আগে অ্যাকাউন্ট তৈরি করুন।";
    return;
  }

  if (isWatchingAd) return;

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
    notice.textContent = "বিজ্ঞাপন দেখানো যায়নি।";

  } finally {
    isWatchingAd = false;
    watchButton.disabled = false;
  }
});

// ==================================
// SUBMIT WITHDRAW
// ==================================

const submitWithdraw = document.getElementById("submitWithdraw");

submitWithdraw.addEventListener("click", async () => {
  if (!currentUser) {
    document.getElementById("withdrawNotice").textContent =
      "আগে অ্যাকাউন্ট তৈরি করুন।";
    return;
  }

  const coins = Number(
    document.getElementById("withdrawCoins").value
  );

  const method =
    document.getElementById("withdrawMethod").value;

  const paymentDetails =
    document.getElementById("paymentDetails").value.trim();

  const withdrawNotice =
    document.getElementById("withdrawNotice");

  if (!Number.isSafeInteger(coins) || coins < 500) {
    withdrawNotice.textContent =
      "সর্বনিম্ন Withdraw 500 Coins।";
    return;
  }

  if (coins > Number(currentUser.coins)) {
    withdrawNotice.textContent =
      "আপনার পর্যাপ্ত Coin নেই।";
    return;
  }

  if (paymentDetails.length < 5) {
    withdrawNotice.textContent =
      "সঠিক Payment Number / ID দিন।";
    return;
  }

  const confirmed = window.confirm(
    coins + " Coins দিয়ে Withdraw Request করবেন?"
  );

  if (!confirmed) return;

  submitWithdraw.disabled = true;
  withdrawNotice.textContent = "Request পাঠানো হচ্ছে...";

  try {
    const result = await apiRequest("/api/withdraw", {
      coins: coins,
      method: method,
      payment_details: paymentDetails
    });

    await refreshBalance();
    await loadWithdrawHistory();

    document.getElementById("paymentDetails").value = "";

    withdrawNotice.textContent =
      "✅ Withdraw Request সফল হয়েছে! Request ID: " +
      result.request_id +
      ". এখন Pending আছে।";

  } catch (error) {
    withdrawNotice.textContent =
      "❌ " + error.message;

  } finally {
    submitWithdraw.disabled = false;
  }
});

// ==================================
// WITHDRAW HISTORY
// ==================================

async function loadWithdrawHistory() {
  const history = document.getElementById("withdrawHistory");

  try {
    const result = await apiRequest(
      "/api/withdraw/history"
    );

    history.replaceChildren();

    if (!result.requests.length) {
      history.textContent = "এখনো কোনো Withdraw Request নেই।";
      return;
    }

    result.requests.forEach(request => {
      const item = document.createElement("div");
      item.className = "history-item";

      const methodNames = {
        bkash: "bKash",
        nagad: "Nagad",
        binance_pay: "Binance Pay",
        usdt_trc20: "USDT TRC20"
      };

      const statusNames = {
        pending: "⏳ Pending",
        approved: "✅ Approved",
        rejected: "❌ Rejected"
      };

      const date = new Date(request.created_at);

      item.textContent =
        "Request #" + request.id +
        " | " + request.coins + " Coins" +
        " | " + (methodNames[request.method] || request.method) +
        " | " + (statusNames[request.status] || request.status) +
        " | " + date.toLocaleString();

      history.appendChild(item);
    });

  } catch (error) {
    history.textContent = "History লোড করা যায়নি।";
    console.error("History error:", error);
  }
}

// ==================================
// ADMIN PANEL
// ==================================

const adminPanel = document.getElementById("adminPanel");
const adminRequests = document.getElementById("adminRequests");
const adminNotice = document.getElementById("adminNotice");

const methodNames = {
  bkash: "bKash",
  nagad: "Nagad",
  binance_pay: "Binance Pay",
  usdt_trc20: "USDT TRC20"
};

async function loadAdminRequests(quiet = false) {
  try {
    const result = await apiRequest(
      "/api/admin/withdrawals"
    );

    adminPanel.hidden = false;
    adminRequests.replaceChildren();

    if (!result.requests.length) {
      adminRequests.textContent = "কোনো Withdraw Request নেই।";
      return;
    }

    result.requests.forEach(request => {
      const card = document.createElement("div");
      card.className = "admin-request";

      const info = document.createElement("p");

      info.textContent =
        "Request #" + request.id +
        "\nTelegram ID: " + request.telegram_id +
        "\nCoins: " + request.coins +
        "\nAdmin payout: ৳" + request.payout_amount_bdt +
        "\nMethod: " + (methodNames[request.method] || request.method) +
        "\nPayment Details: " + request.payment_details +
        "\nStatus: " + request.status;

      card.appendChild(info);

      if (request.status === "pending") {
        const approve = document.createElement("button");
        approve.textContent = "APPROVE";
        approve.className = "action watch";

        approve.addEventListener("click", () => {
          processWithdrawal(request.id, "approved");
        });

        const reject = document.createElement("button");
        reject.textContent = "REJECT";
        reject.className = "action withdraw";

        reject.addEventListener("click", () => {
          processWithdrawal(request.id, "rejected");
        });

        card.appendChild(approve);
        card.appendChild(reject);
      }

      adminRequests.appendChild(card);
    });

    if (!quiet) {
      adminNotice.textContent = "Admin Requests লোড হয়েছে।";
    }

  } catch (error) {
    if (!quiet) {
      adminNotice.textContent = error.message;
    }
  }
}

// ==================================
// ADMIN PROCESS REQUEST
// ==================================

async function processWithdrawal(requestId, status) {
  const action = status === "approved"
    ? "Approve"
    : "Reject";

  const confirmed = window.confirm(
    "Request #" + requestId + " " + action + " করবেন?"
  );

  if (!confirmed) return;

  adminNotice.textContent = "Processing...";

  try {
    await apiRequest("/api/admin/withdrawal/process", {
      request_id: requestId,
      status: status
    });

    adminNotice.textContent =
      status === "approved"
        ? "✅ Request Approved!"
        : "❌ Request Rejected। Coins ফেরত দেওয়া হয়েছে।";

    await loadAdminRequests(true);
    await loadWithdrawHistory();
    await refreshBalance();

  } catch (error) {
    adminNotice.textContent = "Error: " + error.message;
  }
}

// ==================================
// ADMIN RELOAD BUTTON
// ==================================

document.getElementById("loadAdmin").addEventListener(
  "click",
  () => loadAdminRequests()
);

// ==================================
// WITHDRAW BUTTON
// ==================================

document.getElementById("withdraw").addEventListener(
  "click",
  () => {
    document.getElementById("withdrawCoins").focus();
    document.getElementById("withdrawNotice").textContent =
      "Minimum 500 Coins দিয়ে Withdraw করুন।";
  }
);

// ==================================
// START APP
// ==================================

registerUser();
