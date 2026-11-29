// The Express app, separate from server.js so tests can import it without a database or an open port.
const express = require("express");
const errorHandler = require("./middleware/errorHandler");

const app = express();
app.use(express.json());
app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/contacts", require("./routes/contactRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use(errorHandler);

module.exports = app;
