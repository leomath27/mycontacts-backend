const { constants } = require("../constants");

const TITLES = {
    [constants.VALEDATION_ERROR]: "Validation Failed",
    [constants.UNAUTHORIZED]: "Unauthorized",
    [constants.FORBIDDEN]: "Forbidden",
    [constants.NOT_FOUND]: "Not Found",
    [constants.SERVER_ERROR]: "Server Error",
};

// One response per error. Controllers set res.status(...) before throwing; an unset status (200) means a bug, so 500.
const errorHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = res.statusCode >= 400 ? res.statusCode : constants.SERVER_ERROR;
    const body = { title: TITLES[status] || "Error", message: err.message };
    if (process.env.NODE_ENV !== "production") body.stackTrace = err.stack; // never leak stacks in production
    res.status(status).json(body);
};

module.exports = errorHandler;
