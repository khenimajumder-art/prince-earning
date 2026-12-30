const express = require("express");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.send("PRINCE EARNING Backend is running!");
});

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    project: "PRINCE EARNING"
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
