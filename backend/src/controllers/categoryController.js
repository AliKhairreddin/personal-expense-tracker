const db = require("../database");
const { requireUserId } = require("../utils/auth");
const { sendJson } = require("../utils/response");

async function listCategories(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const [rows] = await db.query(
    `
      SELECT
        category_id,
        category_name,
        category_type
      FROM categories
      WHERE user_id = ?
      ORDER BY category_type ASC, category_name ASC
    `,
    [userId]
  );

  sendJson(res, 200, {
    data: rows.map(mapCategory),
  });
}

async function createCategory(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const validation = validateCategory(req.body);
  if (validation.error) {
    return sendJson(res, 400, {
      status: "error",
      message: validation.error,
    });
  }

  try {
    const [result] = await db.query(
      `
        INSERT INTO categories
          (user_id, category_name, category_type)
        VALUES (?, ?, ?)
      `,
      [
        userId,
        validation.value.name,
        validation.value.type,
      ]
    );

    sendJson(res, 201, {
      data: {
        id: Number(result.insertId),
        ...validation.value,
      },
      message: "Category created successfully.",
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return sendJson(res, 409, {
        status: "error",
        message: "A category with this name already exists.",
      });
    }

    throw error;
  }
}

async function updateCategory(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  const validation = validateCategory(req.body);
  if (validation.error) {
    return sendJson(res, 400, {
      status: "error",
      message: validation.error,
    });
  }

  const [existingRows] = await db.query(
    `
      SELECT category_type
      FROM categories
      WHERE category_id = ?
        AND user_id = ?
    `,
    [identifiers.categoryId, identifiers.userId]
  );

  if (!existingRows[0]) {
    return sendNotFound(res);
  }

  if (existingRows[0].category_type !== validation.value.type) {
    const [referenceRows] = await db.query(
      `
        SELECT
          EXISTS(
            SELECT 1
            FROM transactions
            WHERE category_id = ?
              AND user_id = ?
          ) AS used_by_transactions,
          EXISTS(
            SELECT 1
            FROM budgets
            WHERE category_id = ?
              AND user_id = ?
          ) AS used_by_budgets
      `,
      [
        identifiers.categoryId,
        identifiers.userId,
        identifiers.categoryId,
        identifiers.userId,
      ]
    );

    if (
      referenceRows[0].used_by_transactions
      || referenceRows[0].used_by_budgets
    ) {
      return sendJson(res, 409, {
        status: "error",
        message: "A category type cannot be changed while it is used by a transaction or budget.",
      });
    }
  }

  try {
    const [result] = await db.query(
      `
        UPDATE categories
        SET
          category_name = ?,
          category_type = ?
        WHERE category_id = ?
          AND user_id = ?
      `,
      [
        validation.value.name,
        validation.value.type,
        identifiers.categoryId,
        identifiers.userId,
      ]
    );

    if (result.affectedRows === 0) {
      return sendNotFound(res);
    }

    sendJson(res, 200, {
      data: {
        id: identifiers.categoryId,
        ...validation.value,
      },
      message: "Category updated successfully.",
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return sendJson(res, 409, {
        status: "error",
        message: "A category with this name already exists.",
      });
    }

    throw error;
  }
}

async function deleteCategory(req, res) {
  const identifiers = getIdentifiers(req, res);
  if (!identifiers) return;

  try {
    const [result] = await db.query(
      `
        DELETE FROM categories
        WHERE category_id = ?
          AND user_id = ?
      `,
      [identifiers.categoryId, identifiers.userId]
    );

    if (result.affectedRows === 0) {
      return sendNotFound(res);
    }

    sendJson(res, 200, {
      message: "Category deleted successfully.",
    });
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return sendJson(res, 409, {
        status: "error",
        message: "This category is used by a transaction or budget and cannot be deleted.",
      });
    }

    throw error;
  }
}

function getIdentifiers(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return null;

  const categoryId = Number(req.params.id);
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    sendJson(res, 400, {
      status: "error",
      message: "A valid category ID is required.",
    });
    return null;
  }

  return { userId, categoryId };
}

function validateCategory(body = {}) {
  const name = String(body.name || "").trim();
  const type = String(body.type || "");

  if (!name || name.length > 100) {
    return { error: "Category name is required and must be 100 characters or fewer." };
  }

  if (!["income", "expense"].includes(type)) {
    return { error: "Category type must be income or expense." };
  }

  return { value: { name, type } };
}

function mapCategory(category) {
  return {
    id: Number(category.category_id),
    name: category.category_name,
    type: category.category_type,
  };
}

function sendNotFound(res) {
  return sendJson(res, 404, {
    status: "error",
    message: "Category not found.",
  });
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory
};
