
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 10000;

app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    application: "Azure Interview Coach"
  });
});

// Serve the built interview application
app.use(express.static(path.join(__dirname, "dist")));

app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Application running on port ${PORT}`);
});
