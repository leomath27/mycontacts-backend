const jwt = require("jsonwebtoken");

// Always answers: a missing, malformed or invalid token is a 401 (previously a request without an
// Authorization header never got a response and hung until the client timed out).
const validateToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401);
        return next(new Error("User is not authorized or token is missing"));
    }
    try {
        const decoded = jwt.verify(authHeader.split(" ")[1], process.env.ACCESS_TOKEN_SECRET);
        req.user = decoded.user;
        return next();
    } catch (err) {
        res.status(401);
        return next(new Error("User is not authorized"));
    }
};

module.exports = validateToken;
