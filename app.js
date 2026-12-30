
const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
}

const notice = document.getElementById("notice");
const countryName = document.getElementById("countryName");

function makeFlag(code) {
  return code.toUpperCase().replace(/[A-Z]/g, letter =>
    String.fromCodePoint(127397 + letter.charCodeAt(0))
  );
}

async function fetchWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      cache: "no-store"
    });
    if (!response.ok) throw new Error("API error");
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function detectCountry() {
  countryName.textContent = "Detecting...";

  // First service
  try {
    const data = await fetchWithTimeout("https://ipwho.is/");

    if (data.success && data.country && data.country_code) {
      countryName.textContent =
        `${makeFlag(data.country_code)} ${data.country}`;
      return;
    }
  } catch (error) {
    console.log("First country service failed");
  }

  // Backup service
  try {
    const data = await fetchWithTimeout(
      "https://get.geojs.io/v1/ip/geo.json"
    );

    if (data.country && data.country_code) {
      countryName.textContent =
        `${makeFlag(data.country_code)} ${data.country}`;
      return;
    }
  } catch (error) {
    console.log("Backup country service failed");
  }

  countryName.textContent = "🌍 Unknown";
}

detectCountry();

document.getElementById("watchAd").addEventListener("click", () => {
  notice.textContent =
    "বিজ্ঞাপন চালুর জন্য Monetag SDK ও নিরাপদ সার্ভার সংযোগ যুক্ত করতে হবে।";
});

document.getElementById("withdraw").addEventListener("click", () => {
  notice.textContent = "Withdraw ফর্ম পরবর্তী ধাপে যুক্ত করা হবে।";
});

// Demo only: never award coins from frontend.
