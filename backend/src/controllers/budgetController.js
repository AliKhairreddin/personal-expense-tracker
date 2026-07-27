const db = require("../database");
const {
  createBudget: createBudgetInDatabase,
  deleteBudget: deleteBudgetFromDatabase,
  expenseCategoryBelongsToUser,
  getBudget: getBudgetFromDatabase,
  listBudgets: listBudgetsFromDatabase,
  updateBudget: updateBudgetInDatabase,
} = require("../services/budgetService");
const { requireUserId } = require("../utils/auth");
const { sendJson } = require("../utils/response");

async function listBudgets(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const budgets = await listBudgetsFromDatabase(db, userId);
  sendJson(res, 200, {
    data: budgets,
  });
}

async function getBudget(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const budget = await getBudgetFromDatabase(
    db,
    identifiers.userId,
    identifiers.budgetId
  );

  if (!budget) {
    return sendNotFound(res);
  }

  sendJson(res, 200, { data: budget });
}

async function createBudget(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const validation = validateBudget(req.body);
  if (validation.error) {
    return sendJson(res, 400, {
      status: "error",
      message: validation.error,
    });
  }

  if (!await expenseCategoryBelongsToUser(
    db,
    userId,
    validation.value.categoryId
  )) {
    return sendJson(res, 400, {
      status: "error",
      message: "Select an expense category owned by this account.",
    });
  }

  const budget = await createBudgetInDatabase(db, userId, validation.value);
  sendJson(res, 201, {
    data: budget,
    message: "Budget created successfully.",
  });
}

async function updateBudget(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const validation = validateBudget(req.body);
  if (validation.error) {
    return sendJson(res, 400, {
      status: "error",
      message: validation.error,
    });
  }

  if (!await expenseCategoryBelongsToUser(
    db,
    identifiers.userId,
    validation.value.categoryId
  )) {
    return sendJson(res, 400, {
      status: "error",
      message: "Select an expense category owned by this account.",
    });
  }

  const budget = await updateBudgetInDatabase(
    db,
    identifiers.userId,
    identifiers.budgetId,
    validation.value
  );

  if (!budget) {
    return sendNotFound(res);
  }

  sendJson(res, 200, {
    data: budget,
    message: "Budget updated successfully.",
  });
}

async function deleteBudget(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const deleted = await deleteBudgetFromDatabase(
    db,
    identifiers.userId,
    identifiers.budgetId
  );

  if (!deleted) {
    return sendNotFound(res);
  }

  sendJson(res, 200, {
    message: "Budget deleted successfully.",
  });
}

async function compareBudget(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const budget = await getBudgetFromDatabase(
    db,
    identifiers.userId,
    identifiers.budgetId
  );

  if (!budget) {
    return sendNotFound(res);
  }

  sendJson(res, 200, { data: budget });
}

function getIdentifiers(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return null;

  const budgetId = Number(req.params.id);
  if (!Number.isInteger(budgetId) || budgetId <= 0) {
    sendJson(res, 400, {
      status: "error",
      message: "A valid budget ID is required.",
    });
    return null;
  }

  return { userId, budgetId };
}

function validateBudget(body = {}) {
  const rawCategoryId = body.categoryId;
  const categoryId = rawCategoryId === null || rawCategoryId === ""
    ? null
    : Number(rawCategoryId);
  const limit = Number(body.limit);
  const startDate = String(body.startDate || "");
  const endDate = String(body.endDate || "");

  if (
    categoryId !== null
    && (!Number.isInteger(categoryId) || categoryId <= 0)
  ) {
    return { error: "Category must be a positive integer or blank for an overall budget." };
  }

  if (!Number.isFinite(limit) || limit <= 0) {
    return { error: "Budget limit must be greater than zero." };
  }

  if (!isDate(startDate) || !isDate(endDate)) {
    return { error: "Valid budget start and end dates are required." };
  }

  if (endDate < startDate) {
    return { error: "Budget end date cannot be before the start date." };
  }

  return {
    value: {
      categoryId,
      limit,
      startDate,
      endDate,
    },
  };
}

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function sendNotFound(res) {
  return sendJson(res, 404, {
    status: "error",
    message: "Budget not found.",
  });
}

module.exports = {
  listBudgets,
  getBudget,
  createBudget,
  updateBudget,
  deleteBudget,
  compareBudget
};
