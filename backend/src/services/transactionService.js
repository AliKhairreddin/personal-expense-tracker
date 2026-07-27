const TRANSACTION_COLUMNS = `
  transactions.transaction_id,
  transactions.category_id,
  transactions.amount,
  transactions.transaction_type,
  transactions.description,
  DATE_FORMAT(transactions.transaction_date, '%Y-%m-%d') AS transaction_date
`;

async function listTransactions(db, userId, filters = {}) {
  let sql = `
    SELECT ${TRANSACTION_COLUMNS}
    FROM transactions
    WHERE transactions.user_id = ?
  `;
  const params = [userId];

  if (filters.type) {
    sql += " AND transactions.transaction_type = ?";
    params.push(filters.type);
  }

  if (filters.categoryId) {
    sql += " AND transactions.category_id = ?";
    params.push(filters.categoryId);
  }

  if (filters.dateFrom) {
    sql += " AND transactions.transaction_date >= ?";
    params.push(filters.dateFrom);
  }

  if (filters.dateTo) {
    sql += " AND transactions.transaction_date <= ?";
    params.push(filters.dateTo);
  }

  if (filters.search) {
    sql += " AND LOWER(COALESCE(transactions.description, '')) LIKE ?";
    params.push(`%${filters.search.toLowerCase()}%`);
  }

  sql += `
    ORDER BY
      transactions.transaction_date DESC,
      transactions.transaction_id DESC
  `;

  const [rows] = await db.query(sql, params);
  return rows.map(mapTransaction);
}

async function getTransaction(db, userId, transactionId) {
  const [rows] = await db.query(
    `
      SELECT ${TRANSACTION_COLUMNS}
      FROM transactions
      WHERE transactions.transaction_id = ?
        AND transactions.user_id = ?
    `,
    [transactionId, userId]
  );

  return rows[0] ? mapTransaction(rows[0]) : null;
}

async function createTransaction(db, userId, transaction) {
  const [result] = await db.query(
    `
      INSERT INTO transactions
        (
          user_id,
          category_id,
          amount,
          transaction_type,
          description,
          transaction_date
        )
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    [
      userId,
      transaction.categoryId,
      transaction.amount,
      transaction.type,
      transaction.description || null,
      transaction.date,
    ]
  );

  return getTransaction(db, userId, result.insertId);
}

async function updateTransaction(db, userId, transactionId, transaction) {
  const [result] = await db.query(
    `
      UPDATE transactions
      SET
        category_id = ?,
        amount = ?,
        transaction_type = ?,
        description = ?,
        transaction_date = ?
      WHERE transaction_id = ?
        AND user_id = ?
    `,
    [
      transaction.categoryId,
      transaction.amount,
      transaction.type,
      transaction.description || null,
      transaction.date,
      transactionId,
      userId,
    ]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return getTransaction(db, userId, transactionId);
}

async function deleteTransaction(db, userId, transactionId) {
  const [result] = await db.query(
    `
      DELETE FROM transactions
      WHERE transaction_id = ?
        AND user_id = ?
    `,
    [transactionId, userId]
  );

  return result.affectedRows > 0;
}

async function categoryMatchesType(db, userId, categoryId, type) {
  const [rows] = await db.query(
    `
      SELECT category_id
      FROM categories
      WHERE category_id = ?
        AND user_id = ?
        AND category_type = ?
    `,
    [categoryId, userId, type]
  );

  return rows.length > 0;
}

function mapTransaction(row) {
  return {
    id: Number(row.transaction_id),
    categoryId: Number(row.category_id),
    amount: Number(row.amount),
    type: row.transaction_type,
    description: row.description || "",
    date: row.transaction_date,
  };
}

module.exports = {
  categoryMatchesType,
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  mapTransaction,
  updateTransaction,
};
