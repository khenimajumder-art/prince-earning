
const tg = window.Telegram?.WebApp;

const notice = document.getElementById("notice");
const coinBalance = document.getElementById("coinBalance");
const watchButton = document.getElementById("watchAd");

let currentUser = null;
let isWatchingAd = false;

// TELEGRAM
if (tg) {
  tg.ready();
  tg.expand();
}

// API HELPER
async function apiRequest(url, body = {}) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      initData: tg?.initData || "",
      ...body
    })
  });

  const result = await response.json();

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Request failed");
  }

  return result;
}

// REGISTER
async function registerUser() {
  if (!tg || !tg.initData) {
    notice.textContent = "Telegram থেকে অ্যাপটি খুলুন।";
    return;
  }

  try {
    notice.textContent = "Account loading...";

    const result = await apiRequest("/api/register");

    currentUser = result.user;

    await refreshBalance();
    await loadWithdrawHistory();
    await loadAdminRequests(true);

    notice.textContent = "Welcome to PRINCE EARNING!";

  } catch (error) {
    console.error(error);
    notice.textContent = "Account error: " + error.message;
  }
}

// BALANCE
async function refreshBalance() {
  try {
    const result = await apiRequest("/api/balance");

    coinBalance.textContent = result.coins;

    if (currentUser) {
      currentUser.coins = result.coins;
    }

    return Number(result.coins);

  } catch (error) {
    console.error(error);
    return null;
  }
}

// WAIT
function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// WAIT FOR MONETAG SDK
async function waitForMonetagSdk(timeout = 20000) {
  const started = Date.now();

  while (Date.now() - started < timeout) {
    if (typeof window.show_3650259 === "function") {
      return true;
    }

    await wait(250);
  }

  return false;
}

// CHECK REWARD
async function checkReward(previousCoins) {
  notice.textContent = "Checking your reward...";

  for (let i = 0; i < 20; i++) {
    await wait(3000);

    const coins = await refreshBalance();

    if (coins !== null && coins > previousCoins) {
      notice.textContent = "🎉 Coin added successfully!";
      return true;
    }
  }

  notice.textContent =
    "Reward is still processing. Please check balance later.";

  return false;
}

// WATCH ADS
watchButton.addEventListener("click", async () => {
  if (!currentUser || isWatchingAd) {
    return;
  }

  isWatchingAd = true;
  watchButton.disabled = true;

  const previousCoins = Number(currentUser.coins || 0);

  notice.textContent = "Preparing advertisement...";

  try {
    const ready = await waitForMonetagSdk();

    if (!ready) {
      throw new Error("Monetag SDK not loaded. Check index.html.");
    }

    notice.textContent = "Loading advertisement...";

    const ymid =
      "watch_" +
      Date.now() +
      "_" +
      Math.random().toString(36).slice(2, 9);

    const result = await window.show_3650259({
      ymid: ymid,
      requestVar: "watch_ad"
    });

    console.log("Monetag result:", result);

    await checkReward(previousCoins);

  } catch (error) {
    console.error("Advertisement error:", error);

    notice.textContent =
      "Advertisement failed: " + error.message;

  } finally {
    isWatchingAd = false;
    watchButton.disabled = false;
  }
});

// WITHDRAW BUTTON SHOW / HIDE
document.getElementById("withdraw").addEventListener("click", () => {
  const section = document.getElementById("withdrawSection");

  section.hidden = !section.hidden;

  if (!section.hidden) {
    document.getElementById("withdrawCoins").focus();

    document.getElementById("withdrawNotice").textContent =
      "Minimum withdrawal: 500 Coins.";
  }
});

// SUBMIT WITHDRAW
const submitWithdraw = document.getElementById("submitWithdraw");

submitWithdraw.addEventListener("click", async () => {
  const output = document.getElementById("withdrawNotice");

  const coins = Number(
    document.getElementById("withdrawCoins").value
  );

  const method =
    document.getElementById("withdrawMethod").value;

  const paymentDetails =
    document.getElementById("paymentDetails").value.trim();

  if (!currentUser) {
    output.textContent = "Account not ready.";
    return;
  }

  if (!Number.isSafeInteger(coins) || coins < 500) {
    output.textContent = "Minimum withdrawal is 500 Coins.";
    return;
  }

  if (coins > Number(currentUser.coins)) {
    output.textContent = "Insufficient coins.";
    return;
  }

  if (paymentDetails.length < 5) {
    output.textContent = "Enter valid payment details.";
    return;
  }

  if (!confirm("Submit withdrawal request?")) return;

  submitWithdraw.disabled = true;
  output.textContent = "Submitting request...";

  try {
    const result = await apiRequest("/api/withdraw", {
      coins: coins,
      method: method,
      payment_details: paymentDetails
    });

    output.textContent =
      "✅ Request submitted! ID: " + result.request_id;

    document.getElementById("paymentDetails").value = "";

    await refreshBalance();
    await loadWithdrawHistory();

  } catch (error) {
    output.textContent = "Error: " + error.message;

  } finally {
    submitWithdraw.disabled = false;
  }
});

// WITHDRAW HISTORY
async function loadWithdrawHistory() {
  const history = document.getElementById("withdrawHistory");

  try {
    const result = await apiRequest("/api/withdraw/history");

    history.replaceChildren();

    if (!result.requests || result.requests.length === 0) {
      history.textContent = "No withdrawal history yet.";
      return;
    }

    result.requests.forEach(request => {
      const item = document.createElement("div");

      item.className = "history-item";

      item.textContent =
        "Request #" + request.id +
        " | " + request.coins + " Coins" +
        " | " + request.method +
        " | " + request.status +
        " | " + new Date(request.created_at).toLocaleString();

      history.appendChild(item);
    });

  } catch (error) {
    history.textContent = "History loading failed.";
    console.error(error);
  }
}

// ADMIN PANEL
const adminPanel = document.getElementById("adminPanel");
const adminRequests = document.getElementById("adminRequests");
const adminNotice = document.getElementById("adminNotice");

async function loadAdminRequests(quiet = false) {
  try {
    const result = await apiRequest("/api/admin/withdrawals");

    adminPanel.hidden = false;
    adminRequests.replaceChildren();

    if (!result.requests || result.requests.length === 0) {
      adminRequests.textContent = "No withdrawal requests.";
      return;
    }

    result.requests.forEach(request => {
      const card = document.createElement("div");
      card.className = "admin-request";

      const info = document.createElement("pre");

      info.textContent =
        "Request #" + request.id +
        "\nTelegram ID: " + request.telegram_id +
        "\nCoins: " + request.coins +
        "\nPayout: ৳" + request.payout_amount_bdt +
        "\nMethod: " + request.method +
        "\nPayment: " + request.payment_details +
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
      adminNotice.textContent = "Requests loaded.";
    }

  } catch (error) {
    if (!quiet) {
      adminNotice.textContent = error.message;
    }
  }
}

// ADMIN APPROVE / REJECT
async function processWithdrawal(requestId, status) {
  if (!confirm("Confirm " + status + " request #" + requestId + "?")) {
    return;
  }

  adminNotice.textContent = "Processing...";

  try {
    await apiRequest("/api/admin/withdrawal/process", {
      request_id: requestId,
      status: status
    });

    adminNotice.textContent =
      "Request " + status + " successfully.";

    await loadAdminRequests(true);
    await loadWithdrawHistory();
    await refreshBalance();

  } catch (error) {
    adminNotice.textContent = "Error: " + error.message;
  }
}

// ADMIN RELOAD
document.getElementById("loadAdmin").addEventListener("click", () => {
  loadAdminRequests();
});

// START APP
registerUser();
