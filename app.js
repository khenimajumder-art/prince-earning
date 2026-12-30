
const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
}

const notice = document.getElementById("notice");
const countryName = document.getElementById("countryName");

// Detect country from current public IP
async function detectCountry() {
  try {
    countryName.textContent = "Detecting...";

    const response = await fetch("https://ipwho.is/");
    if (!response.ok) throw new Error("Country lookup failed");

    const data = await response.json();

    if (!data.success || !data.country || !data.country_code) {
      throw new Error("Invalid location data");
    }

    const flag = data.country_code
      .toUpperCase()
      .replace(/[A-Z]/g, letter =>
        String.fromCodePoint(127397 + letter.charCodeAt(0))
      );

    countryName.textContent = `${flag} ${data.country}`;
  } catch (error) {
    countryName.textContent = "🌍 Unknown";
    console.error("Country detection error:", error);
  }
}

detectCountry();

document.getElementById("watchAd").addEventListener("click", () => {
  notice.textContent =
    "বিজ্ঞাপন চালুর জন্য Monetag SDK ও নিরাপদ সার্ভার সংযোগ যুক্ত করতে হবে।";
});

document.getElementById("withdraw").addEventListener("click", () => {
  notice.textContent = "Withdraw ফর্ম পরবর্তী ধাপে যুক্ত করা হবে।";
});

// Demo only: never award coins from this frontend.
// Real rewards must be credited by a backend after verified ad completion.
