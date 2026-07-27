const jwt = require("jsonwebtoken");
const { sendJson } = require("./response");

const TOKEN_LIFETIME = "24h";

function getJwtSecret() {
  return process.env.JWT_SECRET || "expense-tracker-development-secret";
}

function createToken(user) {
  return jwt.sign(
    {
      id: Number(user.user_id ?? user.id),
      email: user.email,
    },
    getJwtSecret(),
    { expiresIn: TOKEN_LIFETIME }
  );
}

function attachAuthenticatedUser(req) {
  const authorization = String(req.headers.authorization || "");
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    req.user = null;
    return;
  }

  try {
    const payload = jwt.verify(match[1], getJwtSecret());
    const userId = Number(payload.id);

    req.user = Number.isInteger(userId) && userId > 0
      ? { id: userId, email: payload.email }
      : null;
  } catch {
    req.user = null;
  }
}

function requireUserId(req, res) {
  const userId = Number(req.user?.id);

  if (!Number.isInteger(userId) || userId <= 0) {
    sendJson(res, 401, {
      status: "error",
      message: "Authentication is required.",
    });
    return null;
  }

  return userId;
}

module.exports = {
  attachAuthenticatedUser,
  createToken,
  requireUserId,
};
