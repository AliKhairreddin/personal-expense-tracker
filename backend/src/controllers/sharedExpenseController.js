const db = require("../database");
const {
  listSharedExpenses: listSharedExpensesFromDatabase,
  getSharedExpense: getSharedExpenseFromDatabase,
  createSharedExpense: createSharedExpenseInDatabase,
  updateSharedExpense: updateSharedExpenseInDatabase,
  deleteSharedExpense: deleteSharedExpenseFromDatabase,
  listMembers: listMembersFromDatabase,
  addMember: addMemberToDatabase,
  updateMember: updateMemberInDatabase,
  deleteMember: deleteMemberFromDatabase,
} = require("../services/sharedExpenseService");
const { sendJson } = require("../utils/response");

async function listSharedExpenses(req, res) {
  const userId = getUserId(req);
  if (!userId) return sendInvalidUser(res);

  const sharedExpenses = await listSharedExpensesFromDatabase(db, userId);
  sendJson(res, 200, { data: sharedExpenses });
}

async function getSharedExpense(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const sharedExpense = await getSharedExpenseFromDatabase(
    db,
    identifiers.userId,
    identifiers.expenseId
  );

  if (!sharedExpense) {
    sendJson(res, 404, {
      status: "error",
      message: "Shared expense not found.",
    });
    return;
  }

  sendJson(res, 200, { data: sharedExpense });
}

async function createSharedExpense(req, res) {
  const userId = getUserId(req);
  if (!userId) return sendInvalidUser(res);

  const validation = validateExpense(req.body);
  if (validation.error) {
    sendJson(res, 400, {
      status: "error",
      message: validation.error,
    });
    return;
  }

  const sharedExpense = await createSharedExpenseInDatabase(
    db,
    userId,
    validation.value
  );

  sendJson(res, 201, {
    data: sharedExpense,
    message: "Shared expense created successfully.",
  });
}

async function updateSharedExpense(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const validation = validateExpense(req.body);
  if (validation.error) {
    sendJson(res, 400, {
      status: "error",
      message: validation.error,
    });
    return;
  }

  const existingExpense = await getSharedExpenseFromDatabase(
    db,
    identifiers.userId,
    identifiers.expenseId
  );

  if (!existingExpense) {
    return sendJson(res, 404, {
      status: "error",
      message: "Shared expense not found.",
    });
  }

  const assignedAmount = existingExpense.members.reduce(
    (sum, member) => sum + member.share,
    0
  );

  if (assignedAmount > validation.value.totalAmount + 0.001) {
    return sendJson(res, 409, {
      status: "error",
      message: "The total cannot be lower than the amount already assigned to members.",
    });
  }

  const sharedExpense = await updateSharedExpenseInDatabase(
    db,
    identifiers.userId,
    identifiers.expenseId,
    validation.value
  );

  if (!sharedExpense) {
    sendJson(res, 404, {
      status: "error",
      message: "Shared expense not found.",
    });
    return;
  }

  sendJson(res, 200, {
    data: sharedExpense,
    message: "Shared expense updated successfully.",
  });
}

async function deleteSharedExpense(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const deleted = await deleteSharedExpenseFromDatabase(
    db,
    identifiers.userId,
    identifiers.expenseId
  );

  if (!deleted) {
    sendJson(res, 404, {
      status: "error",
      message: "Shared expense not found.",
    });
    return;
  }

  sendJson(res, 200, {
    message: "Shared expense deleted successfully.",
  });
}

async function listMembers(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const members = await listMembersFromDatabase(
    db,
    identifiers.userId,
    identifiers.expenseId
  );

  sendJson(res, 200, {
    sharedExpenseId: identifiers.expenseId,
    data: members,
  });
}

async function addMember(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const validation = validateMember(req.body);
  if (validation.error) {
    sendJson(res, 400, {
      status: "error",
      message: validation.error,
    });
    return;
  }

  const expense = await getSharedExpenseFromDatabase(
    db,
    identifiers.userId,
    identifiers.expenseId
  );

  if (!expense) {
    return sendJson(res, 404, {
      status: "error",
      message: "Shared expense not found.",
    });
  }

  const assignedAmount = expense.members.reduce(
    (sum, member) => sum + member.share,
    0
  );

  if (assignedAmount + validation.value.share > expense.totalAmount + 0.001) {
    return sendJson(res, 409, {
      status: "error",
      message: "Member shares cannot exceed the shared expense total.",
    });
  }

  const member = await addMemberToDatabase(
    db,
    identifiers.userId,
    identifiers.expenseId,
    validation.value
  );

  if (!member) {
    sendJson(res, 404, {
      status: "error",
      message: "Shared expense not found.",
    });
    return;
  }

  sendJson(res, 201, {
    data: member,
    message: "Member added successfully.",
  });
}

async function updateMember(req, res) {
  const identifiers = getIdentifiers(req, res, true);
  if (!identifiers) return;

  const validation = validateMember(req.body);
  if (validation.error) {
    sendJson(res, 400, {
      status: "error",
      message: validation.error,
    });
    return;
  }

  const expense = await getSharedExpenseFromDatabase(
    db,
    identifiers.userId,
    identifiers.expenseId
  );
  const existingMember = expense?.members.find(
    (member) => member.id === identifiers.memberId
  );

  if (!existingMember) {
    return sendJson(res, 404, {
      status: "error",
      message: "Shared-expense member not found.",
    });
  }

  const otherAssignedAmount = expense.members
    .filter((member) => member.id !== identifiers.memberId)
    .reduce((sum, member) => sum + member.share, 0);

  if (
    otherAssignedAmount + validation.value.share
    > expense.totalAmount + 0.001
  ) {
    return sendJson(res, 409, {
      status: "error",
      message: "Member shares cannot exceed the shared expense total.",
    });
  }

  const member = await updateMemberInDatabase(
    db,
    identifiers.userId,
    identifiers.expenseId,
    identifiers.memberId,
    validation.value
  );

  if (!member) {
    sendJson(res, 404, {
      status: "error",
      message: "Shared-expense member not found.",
    });
    return;
  }

  sendJson(res, 200, {
    data: member,
    message: "Member updated successfully.",
  });
}

async function deleteMember(req, res) {
  const identifiers = getIdentifiers(req, res, true);
  if (!identifiers) return;

  const deleted = await deleteMemberFromDatabase(
    db,
    identifiers.userId,
    identifiers.expenseId,
    identifiers.memberId
  );

  if (!deleted) {
    sendJson(res, 404, {
      status: "error",
      message: "Shared-expense member not found.",
    });
    return;
  }

  sendJson(res, 200, {
    message: "Member deleted successfully.",
  });
}

function getIdentifiers(req, res, includeMember = false) {
  const userId = getUserId(req);
  const expenseId = getPositiveInteger(req.params.id);
  const memberId = includeMember
    ? getPositiveInteger(req.params.memberId)
    : undefined;

  if (!userId) {
    sendInvalidUser(res);
    return null;
  }

  if (!expenseId || (includeMember && !memberId)) {
    sendJson(res, 400, {
      status: "error",
      message: includeMember
        ? "Valid shared-expense and member IDs are required."
        : "A valid shared-expense ID is required.",
    });
    return null;
  }

  return { userId, expenseId, memberId };
}

function getUserId(req) {
  return getPositiveInteger(req.user?.id);
}

function getPositiveInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

function validateExpense(body = {}) {
  const title = String(body.title || "").trim();
  const totalAmount = Number(body.totalAmount);
  const description = String(body.description || "").trim();
  const date = String(body.date || "");

  if (!title || title.length > 150) {
    return { error: "Title is required and must be 150 characters or fewer." };
  }

  if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
    return { error: "Total amount must be greater than zero." };
  }

  if (description.length > 255) {
    return { error: "Description must be 255 characters or fewer." };
  }

  if (!isDate(date)) {
    return { error: "A valid expense date is required." };
  }

  return {
    value: { title, totalAmount, description, date },
  };
}

function validateMember(body = {}) {
  const name = String(body.name || "").trim();
  const share = Number(body.share);

  if (!name || name.length > 100) {
    return { error: "Member name is required and must be 100 characters or fewer." };
  }

  if (!Number.isFinite(share) || share <= 0) {
    return { error: "Member share must be greater than zero." };
  }

  return {
    value: {
      name,
      share,
      paid: body.paid === true,
    },
  };
}

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function sendInvalidUser(res) {
  sendJson(res, 401, {
    status: "error",
    message: "Authentication is required.",
  });
}

module.exports = {
  listSharedExpenses,
  getSharedExpense,
  createSharedExpense,
  updateSharedExpense,
  deleteSharedExpense,
  listMembers,
  addMember,
  updateMember,
  deleteMember,
};
