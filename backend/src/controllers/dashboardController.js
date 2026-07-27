const db = require("../database");
const { getDashboardSummary } = require("../services/dashboardService");
const { requireUserId } = require("../utils/auth");
const { sendJson } = require("../utils/response");

async function getSummary(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const summary = await getDashboardSummary(db, userId);

  sendJson(res, 200, {
    data: summary,
  });
}

module.exports = {
  getSummary,
};
