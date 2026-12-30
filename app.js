
const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
}

const notice = document.getElementById("notice");
const countryName = document.getElementById("countryName");

window.geoip = function(data) {
  if (data && data.country && data.country_code) {
    const flag = data.country_code.toUpperCase().replace(
      /[A-Z]/g,
      letter => String.fromCodePoint(127397 + letter.charCodeAt(0))
    );

    countryName.textContent = `${flag} ${data.country}`;
  } else {
    countryName.textContent = "🌍 Unknown";
  }
};

const geoScript = document.createElement("script");
geoScript.src = "https://get.geojs.io/v1/ip/geo.js";
geoScript.async = true;

geoScript.onerror = function() {
  countryName.textContent = "🌍 Unknown";
};

document.head.appendChild(geoScript);

setTimeout(() => {
  if (countryName.textContent === "Detecting...") {
    countryName.textContent = "🌍 Unknown";
  }
}, 10000);

document.getElementById("watchAd").addEventListener("click", () => {
  notice.textContent =
    "বিজ্ঞাপন চালুর জন্য Monetag SDK ও নিরাপদ সার্ভার সংযোগ যুক্ত করতে হবে।";
});

document.getElementById("withdraw").addEventListener("click", () => {
  notice.textContent = "Withdraw ফর্ম পরবর্তী ধাপে যুক্ত করা হবে।";
});

// Demo only: never award coins from frontend.
