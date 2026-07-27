const EXPENSE_COLUMNS = `
  shared_expense_id,
  title,
  total_amount,
  description,
  DATE_FORMAT(expense_date, '%Y-%m-%d') AS expense_date
`;

async function listSharedExpenses(db, userId) {
  const [expenseRows] = await db.query(
    `
      SELECT ${EXPENSE_COLUMNS}
      FROM shared_expenses
      WHERE user_id = ?
      ORDER BY expense_date DESC, shared_expense_id DESC
    `,
    [userId]
  );

  return attachMembers(db, expenseRows);
}

async function getSharedExpense(db, userId, expenseId) {
  const [expenseRows] = await db.query(
    `
      SELECT ${EXPENSE_COLUMNS}
      FROM shared_expenses
      WHERE shared_expense_id = ?
        AND user_id = ?
    `,
    [expenseId, userId]
  );

  const expenses = await attachMembers(db, expenseRows);
  return expenses[0] || null;
}

async function createSharedExpense(db, userId, expense) {
  const [result] = await db.query(
    `
      INSERT INTO shared_expenses
        (user_id, title, total_amount, description, expense_date)
      VALUES (?, ?, ?, ?, ?)
    `,
    [
      userId,
      expense.title,
      expense.totalAmount,
      expense.description || null,
      expense.date,
    ]
  );

  return getSharedExpense(db, userId, result.insertId);
}

async function updateSharedExpense(db, userId, expenseId, expense) {
  const [result] = await db.query(
    `
      UPDATE shared_expenses
      SET
        title = ?,
        total_amount = ?,
        description = ?,
        expense_date = ?
      WHERE shared_expense_id = ?
        AND user_id = ?
    `,
    [
      expense.title,
      expense.totalAmount,
      expense.description || null,
      expense.date,
      expenseId,
      userId,
    ]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return getSharedExpense(db, userId, expenseId);
}

async function deleteSharedExpense(db, userId, expenseId) {
  await db.query(
    `
      DELETE FROM shared_expense_members
      WHERE shared_expense_id IN (
        SELECT shared_expense_id
        FROM shared_expenses
        WHERE shared_expense_id = ?
          AND user_id = ?
      )
    `,
    [expenseId, userId]
  );

  const [result] = await db.query(
    `
      DELETE FROM shared_expenses
      WHERE shared_expense_id = ?
        AND user_id = ?
    `,
    [expenseId, userId]
  );

  return result.affectedRows > 0;
}

async function listMembers(db, userId, expenseId) {
  const [rows] = await db.query(
    `
      SELECT
        members.shared_member_id,
        members.member_name,
        members.amount_owed,
        members.paid_status
      FROM shared_expense_members AS members
      INNER JOIN shared_expenses AS expenses
        ON expenses.shared_expense_id = members.shared_expense_id
      WHERE members.shared_expense_id = ?
        AND expenses.user_id = ?
      ORDER BY members.shared_member_id ASC
    `,
    [expenseId, userId]
  );

  return rows.map(mapMember);
}

async function addMember(db, userId, expenseId, member) {
  const [expenseRows] = await db.query(
    `
      SELECT shared_expense_id
      FROM shared_expenses
      WHERE shared_expense_id = ?
        AND user_id = ?
    `,
    [expenseId, userId]
  );

  if (expenseRows.length === 0) {
    return null;
  }

  const [result] = await db.query(
    `
      INSERT INTO shared_expense_members
        (shared_expense_id, member_name, amount_owed, paid_status)
      VALUES (?, ?, ?, ?)
    `,
    [expenseId, member.name, member.share, member.paid]
  );

  return getMember(db, userId, expenseId, result.insertId);
}

async function updateMember(db, userId, expenseId, memberId, member) {
  const [result] = await db.query(
    `
      UPDATE shared_expense_members AS members
      INNER JOIN shared_expenses AS expenses
        ON expenses.shared_expense_id = members.shared_expense_id
      SET
        members.member_name = ?,
        members.amount_owed = ?,
        members.paid_status = ?
      WHERE members.shared_member_id = ?
        AND members.shared_expense_id = ?
        AND expenses.user_id = ?
    `,
    [
      member.name,
      member.share,
      member.paid,
      memberId,
      expenseId,
      userId,
    ]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return getMember(db, userId, expenseId, memberId);
}

async function deleteMember(db, userId, expenseId, memberId) {
  const [result] = await db.query(
    `
      DELETE members
      FROM shared_expense_members AS members
      INNER JOIN shared_expenses AS expenses
        ON expenses.shared_expense_id = members.shared_expense_id
      WHERE members.shared_member_id = ?
        AND members.shared_expense_id = ?
        AND expenses.user_id = ?
    `,
    [memberId, expenseId, userId]
  );

  return result.affectedRows > 0;
}

async function attachMembers(db, expenseRows) {
  if (expenseRows.length === 0) {
    return [];
  }

  const expenseIds = expenseRows.map((row) => Number(row.shared_expense_id));
  const placeholders = expenseIds.map(() => "?").join(", ");
  const [memberRows] = await db.query(
    `
      SELECT
        shared_member_id,
        shared_expense_id,
        member_name,
        amount_owed,
        paid_status
      FROM shared_expense_members
      WHERE shared_expense_id IN (${placeholders})
      ORDER BY shared_member_id ASC
    `,
    expenseIds
  );

  const membersByExpense = new Map();
  memberRows.forEach((row) => {
    const expenseId = Number(row.shared_expense_id);
    const members = membersByExpense.get(expenseId) || [];
    members.push(mapMember(row));
    membersByExpense.set(expenseId, members);
  });

  return expenseRows.map((row) => {
    const expense = mapExpense(row);

    return {
      ...expense,
      members: membersByExpense.get(expense.id) || [],
    };
  });
}

async function getMember(db, userId, expenseId, memberId) {
  const [rows] = await db.query(
    `
      SELECT
        members.shared_member_id,
        members.member_name,
        members.amount_owed,
        members.paid_status
      FROM shared_expense_members AS members
      INNER JOIN shared_expenses AS expenses
        ON expenses.shared_expense_id = members.shared_expense_id
      WHERE members.shared_member_id = ?
        AND members.shared_expense_id = ?
        AND expenses.user_id = ?
    `,
    [memberId, expenseId, userId]
  );

  return rows[0] ? mapMember(rows[0]) : null;
}

function mapExpense(row) {
  return {
    id: Number(row.shared_expense_id),
    title: row.title,
    totalAmount: Number(row.total_amount),
    description: row.description || "",
    date: row.expense_date,
  };
}

function mapMember(row) {
  return {
    id: Number(row.shared_member_id),
    name: row.member_name,
    share: Number(row.amount_owed),
    paid: Boolean(row.paid_status),
  };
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
