const express = require("express");

const router = express.Router({ mergeParams: true });

// Sirve para saber que la API está viva (y para el health check de Render)
router.get("/health", (req, res) => {
  res.json({ message: "ok" });
});

module.exports = router;
