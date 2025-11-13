const { v4: uuidv4 } = require("uuid");
const logger = require("../utils/logger");

const requestIdMiddleware = (req, res, next) => {
  req.requestId = req.headers["x-request-id"] || uuidv4();
  res.setHeader("X-Request-ID", req.requestId);
  next();
};

module.exports = requestIdMiddleware;
