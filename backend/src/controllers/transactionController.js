const db = require("../database");
const { sendJson } = require("../utils/response");

async function listTransactions(req, res) {
    try {
        const userId = 1;

        const { type, categoryId } = req.query;

        let sql = `
            SELECT *
            FROM transactions
            WHERE user_id = ?
        `;

        const params = [userId];

        if (type) {
            sql += " AND transaction_type = ?";
            params.push(type);
        }

        if (categoryId) {
            sql += " AND category_id = ?";
            params.push(categoryId);
        }

        sql += " ORDER BY transaction_date DESC";

        const [rows] = await db.query(sql, params);

        sendJson(res, 200, {
            data: rows
        });

    } catch (error) {
        console.error("LIST TRANSACTION ERROR:", error);

        sendJson(res, 500, {
            message: error.message
        });
    }
}

async function getTransaction(req, res) {
  try {
      const transactionId = req.params.id;

      const [rows] = await db.query(
          `
          SELECT *
          FROM transactions
          WHERE transaction_id = ?
          `,
          [transactionId]
      );

      if (rows.length === 0) {
          return sendJson(res, 404, {
              message: "Transaction not found."
          });
      }

      sendJson(res, 200, {
          data: rows[0]
      });

  } catch (error) {
      console.error("GET TRANSACTION ERROR:", error);

      sendJson(res, 500, {
          message: error.message
      });
  }
}

async function createTransaction(req, res) {
  try {
      const {
          categoryId,
          amount,
          type,
          description,
          date
      } = req.body;

      const userId = 1;

      if (!categoryId || !amount || !type || !date) {
          return sendJson(res, 400, {
              message: "Category, amount, type, and date are required."
          });
      }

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
              categoryId,
              amount,
              type,
              description || null,
              date
          ]
      );

      sendJson(res, 201, {
          data: {
              id: result.insertId,
              categoryId,
              amount,
              type,
              description: description || null,
              date
          },
          message: "Transaction created successfully."
      });
  } catch (error) {
      console.error("CREATE TRANSACTION ERROR:", error);

      sendJson(res, 500, {
          message: error.message
      });
  }
}

async function updateTransaction(req, res) {
  try {
      const transactionId = req.params.id;

      const {
          categoryId,
          amount,
          type,
          description,
          date
      } = req.body;

      if (!categoryId || !amount || !type || !date) {
          return sendJson(res, 400, {
              message: "Category, amount, type, and date are required."
          });
      }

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
          `,
          [
              categoryId,
              amount,
              type,
              description || null,
              date,
              transactionId
          ]
      );

      if (result.affectedRows === 0) {
          return sendJson(res, 404, {
              message: "Transaction not found."
          });
      }

      sendJson(res, 200, {
          data: {
              id: Number(transactionId),
              categoryId,
              amount,
              type,
              description: description || null,
              date
          },
          message: "Transaction updated successfully."
      });
  } catch (error) {
      console.error("UPDATE TRANSACTION ERROR:", error);

      sendJson(res, 500, {
          message: error.message
      });
  }
}

async function deleteTransaction(req, res) {
  try {
      const transactionId = req.params.id;

      const [result] = await db.query(
          `
          DELETE FROM transactions
          WHERE transaction_id = ?
          `,
          [transactionId]
      );

      if (result.affectedRows === 0) {
          return sendJson(res, 404, {
              message: "Transaction not found."
          });
      }

      sendJson(res, 200, {
          message: "Transaction deleted successfully."
      });
  } catch (error) {
      console.error("DELETE TRANSACTION ERROR:", error);

      sendJson(res, 500, {
          message: error.message
      });
  }
}

module.exports = {
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction
};
