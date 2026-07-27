const BUDGET_SELECT = `
  SELECT
    budgets.budget_id,
    budgets.category_id,
    COALESCE(categories.category_name, 'Overall budget') AS category_name,
    COALESCE(categories.category_type, 'expense') AS category_type,
    budgets.budget_amount,
    DATE_FORMAT(budgets.start_date, '%Y-%m-%d') AS start_date,
    DATE_FORMAT(budgets.end_date, '%Y-%m-%d') AS end_date,
    COALESCE(
      (
        SELECT SUM(transactions.amount)
        FROM transactions
        WHERE transactions.user_id = budgets.user_id
          AND transactions.transaction_type = 'expense'
          AND transactions.transaction_date
            BETWEEN budgets.start_date AND budgets.end_date
          AND (
            budgets.category_id IS NULL
            OR transactions.category_id = budgets.category_id
          )
      ),
      0
    ) AS spent
  FROM budgets
  LEFT JOIN categories
    ON categories.category_id = budgets.category_id
`;

async function listBudgets(db, userId) {
  const [rows] = await db.query(
    `
      ${BUDGET_SELECT}
      WHERE budgets.user_id = ?
      ORDER BY budgets.start_date DESC, budgets.budget_id DESC
    `,
    [userId]
  );

  return rows.map(mapBudget);
}

async function getBudget(db, userId, budgetId) {
  const [rows] = await db.query(
    `
      ${BUDGET_SELECT}
      WHERE budgets.budget_id = ?
        AND budgets.user_id = ?
    `,
    [budgetId, userId]
  );

  return rows[0] ? mapBudget(rows[0]) : null;
}

async function createBudget(db, userId, budget) {
  const [result] = await db.query(
    `
      INSERT INTO budgets
        (user_id, category_id, budget_amount, start_date, end_date)
      VALUES (?, ?, ?, ?, ?)
    `,
    [
      userId,
      budget.categoryId,
      budget.limit,
      budget.startDate,
      budget.endDate,
    ]
  );

  return getBudget(db, userId, result.insertId);
}

async function updateBudget(db, userId, budgetId, budget) {
  const [result] = await db.query(
    `
      UPDATE budgets
      SET
        category_id = ?,
        budget_amount = ?,
        start_date = ?,
        end_date = ?
      WHERE budget_id = ?
        AND user_id = ?
    `,
    [
      budget.categoryId,
      budget.limit,
      budget.startDate,
      budget.endDate,
      budgetId,
      userId,
    ]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return getBudget(db, userId, budgetId);
}

async function deleteBudget(db, userId, budgetId) {
  const [result] = await db.query(
    `
      DELETE FROM budgets
      WHERE budget_id = ?
        AND user_id = ?
    `,
    [budgetId, userId]
  );

  return result.affectedRows > 0;
}

async function expenseCategoryBelongsToUser(db, userId, categoryId) {
  if (categoryId === null) {
    return true;
  }

  const [rows] = await db.query(
    `
      SELECT category_id
      FROM categories
      WHERE category_id = ?
        AND user_id = ?
        AND category_type = 'expense'
    `,
    [categoryId, userId]
  );

  return rows.length > 0;
}

function mapBudget(row) {
  const limit = Number(row.budget_amount);
  const spent = Number(row.spent);
  const remaining = limit - spent;

  return {
    id: Number(row.budget_id),
    categoryId: row.category_id === null ? null : Number(row.category_id),
    categoryName: row.category_name,
    categoryType: row.category_type,
    limit,
    spent,
    remaining,
    percentUsed: limit > 0 ? (spent / limit) * 100 : 0,
    startDate: row.start_date,
    endDate: row.end_date,
  };
}

module.exports = {
  createBudget,
  deleteBudget,
  expenseCategoryBelongsToUser,
  getBudget,
  listBudgets,
  mapBudget,
  updateBudget,
};
