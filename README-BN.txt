# PRINCE EARNING — Mini App starter

এটি SAFI EARN-এর দেওয়া রেফারেন্সের কাছাকাছি একটি প্রথম UI starter।

## ফাইল
- `index.html` — Dashboard structure
- `style.css` — dark purple + neon cyan/green design
- `app.js` — Telegram Web App initialization এবং demo button messages

## গুরুত্বপূর্ণ
এটি এখনো production earning app নয়:
- Monetag SDK সংযুক্ত করা হয়নি।
- বিজ্ঞাপন completion যাচাই করা হয় না।
- আসল wallet বা withdraw নেই।
- frontend থেকে কখনো coins যোগ করবেন না। Backend-এ verified Monetag callback পাওয়ার পরই credit করতে হবে।
- Bot token কখনো এই ফাইলগুলোতে বসাবেন না।

## পরের ধাপ
এই ফাইলগুলো HTTPS hosting-এ deploy করে URL নিতে হবে। তারপর BotFather-এর Mini App / menu button-এ সেই URL যুক্ত করা হবে।
