document.getElementById("watchAd").addEventListener("click", async () => {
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
