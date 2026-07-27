const db = require("../database");
const {
  categoryMatchesType,
  createTransaction: createTransactionInDatabase,
  deleteTransaction: deleteTransactionFromDatabase,
  getTransaction: getTransactionFromDatabase,
  listTransactions: listTransactionsFromDatabase,
  updateTransaction: updateTransactionInDatabase,
} = require("../services/transactionService");
const { requireUserId } = require("../utils/auth");
const { sendJson } = require("../utils/response");

async function listTransactions(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const filters = validateFilters(req.query);
  if (filters.error) {
    return sendJson(res, 400, {
      status: "error",
      message: filters.error,
    });
  }

  const transactions = await listTransactionsFromDatabase(
    db,
    userId,
    filters.value
  );
  sendJson(res, 200, { data: transactions });
}

async function getTransaction(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const transaction = await getTransactionFromDatabase(
    db,
    identifiers.userId,
    identifiers.transactionId
  );

  if (!transaction) {
    return sendNotFound(res);
  }

  sendJson(res, 200, { data: transaction });
}

async function createTransaction(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const validation = validateTransaction(req.body);
  if (validation.error) {
    return sendJson(res, 400, {
      status: "error",
      message: validation.error,
    });
  }

  if (!await ownsMatchingCategory(userId, validation.value)) {
    return sendJson(res, 400, {
      status: "error",
      message: "Select a category owned by this account that matches the transaction type.",
    });
  }

  const transaction = await createTransactionInDatabase(
    db,
    userId,
    validation.value
  );

  sendJson(res, 201, {
    data: transaction,
    message: "Transaction created successfully.",
  });
}

async function updateTransaction(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const validation = validateTransaction(req.body);
  if (validation.error) {
    return sendJson(res, 400, {
      status: "error",
      message: validation.error,
    });
  }

  if (!await ownsMatchingCategory(identifiers.userId, validation.value)) {
    return sendJson(res, 400, {
      status: "error",
      message: "Select a category owned by this account that matches the transaction type.",
    });
  }

  const transaction = await updateTransactionInDatabase(
    db,
    identifiers.userId,
    identifiers.transactionId,
    validation.value
  );

  if (!transaction) {
    return sendNotFound(res);
  }

  sendJson(res, 200, {
    data: transaction,
    message: "Transaction updated successfully.",
  });
}

async function deleteTransaction(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const deleted = await deleteTransactionFromDatabase(
    db,
    identifiers.userId,
    identifiers.transactionId
  );

  if (!deleted) {
    return sendNotFound(res);
  }

  sendJson(res, 200, {
    message: "Transaction deleted successfully.",
  });
}

async function ownsMatchingCategory(userId, transaction) {
  return categoryMatchesType(
    db,
    userId,
    transaction.categoryId,
    transaction.type
  );
}

function getIdentifiers(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return null;

  const transactionId = getPositiveInteger(req.params.id);
  if (!transactionId) {
    sendJson(res, 400, {
      status: "error",
      message: "A valid transaction ID is required.",
    });
    return null;
  }

  return { userId, transactionId };
}

function validateTransaction(body = {}) {
  const categoryId = getPositiveInteger(body.categoryId);
  const amount = Number(body.amount);
  const type = String(body.type || "");
  const description = String(body.description || "").trim();
  const date = String(body.date || "");

  if (!categoryId) {
    return { error: "A valid category is required." };
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: "Amount must be greater than zero." };
  }

  if (!["income", "expense"].includes(type)) {
    return { error: "Transaction type must be income or expense." };
  }

  if (description.length > 255) {
    return { error: "Description must be 255 characters or fewer." };
  }

  if (!isDate(date)) {
    return { error: "A valid transaction date is required." };
  }

  return {
    value: {
      categoryId,
      amount,
      type,
      description,
      date,
    },
  };
}

function validateFilters(query = {}) {
  const type = query.type && query.type !== "all" ? String(query.type) : null;
  const categoryId = query.categoryId && query.categoryId !== "all"
    ? getPositiveInteger(query.categoryId)
    : null;
  const dateFrom = query.dateFrom ? String(query.dateFrom) : null;
  const dateTo = query.dateTo ? String(query.dateTo) : null;
  const search = String(query.search || "").trim().slice(0, 255);

  if (type && !["income", "expense"].includes(type)) {
    return { error: "Transaction filter type must be income or expense." };
  }

  if (query.categoryId && query.categoryId !== "all" && !categoryId) {
    return { error: "Category filter must be a positive integer." };
  }

  if ((dateFrom && !isDate(dateFrom)) || (dateTo && !isDate(dateTo))) {
    return { error: "Transaction date filters must use YYYY-MM-DD." };
  }

  if (dateFrom && dateTo && dateTo < dateFrom) {
    return { error: "The end date cannot be before the start date." };
  }

  return {
    value: {
      type,
      categoryId,
      dateFrom,
      dateTo,
      search,
    },
  };
}

function getPositiveInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function sendNotFound(res) {
  return sendJson(res, 404, {
    status: "error",
    message: "Transaction not found.",
  });
}

module.exports = {
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction
};
