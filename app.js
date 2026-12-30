const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}
const notice = document.getElementById("notice");
document.getElementById("watchAd").addEventListener("click", () => {
  notice.textContent = "বিজ্ঞাপন চালুর জন্য Monetag SDK ও নিরাপদ সার্ভার সংযোগ যুক্ত করতে হবে।";
});
document.getElementById("withdraw").addEventListener("click", () => {
  notice.textContent = "Withdraw ফর্ম পরবর্তী ধাপে যুক্ত করা হবে।";
});
// Demo only: balance starts at zero. Never award coins from this frontend.
// Real rewards must be credited by a backend after a verified ad-network callback.
