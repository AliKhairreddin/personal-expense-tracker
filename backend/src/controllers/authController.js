const bcrypt = require("bcryptjs");
const db = require("../database");
const { createToken, requireUserId } = require("../utils/auth");
const { sendJson } = require("../utils/response");

const DEFAULT_CATEGORIES = [
  ["Food & Dining", "expense"],
  ["Transportation", "expense"],
  ["Housing", "expense"],
  ["Entertainment", "expense"],
  ["Health", "expense"],
  ["Shopping", "expense"],
  ["Education", "expense"],
  ["Salary", "income"],
];

async function register(req, res) {
  const validation = validateCredentials(req.body, true);
  if (validation.error) {
    return sendJson(res, 400, { status: "error", message: validation.error });
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    const passwordHash = await bcrypt.hash(validation.value.password, 10);
    const [result] = await connection.query(
      `
        INSERT INTO users (name, email, password_hash)
        VALUES (?, ?, ?)
      `,
      [
        validation.value.name,
        validation.value.email,
        passwordHash,
      ]
    );

    for (const [categoryName, categoryType] of DEFAULT_CATEGORIES) {
      await connection.query(
        `
          INSERT INTO categories (user_id, category_name, category_type)
          VALUES (?, ?, ?)
        `,
        [result.insertId, categoryName, categoryType]
      );
    }

    await connection.commit();

    const user = {
      id: Number(result.insertId),
      name: validation.value.name,
      email: validation.value.email,
    };

    return sendJson(res, 201, {
      data: {
        token: createToken(user),
        user,
      },
      message: "Account created successfully.",
    });
  } catch (error) {
    await connection.rollback();

    if (error.code === "ER_DUP_ENTRY") {
      return sendJson(res, 409, {
        status: "error",
        message: "An account with this email already exists.",
      });
    }

    console.error("REGISTER ERROR:", error);
    return sendJson(res, 500, {
      status: "error",
      message: "Account registration failed.",
    });
  } finally {
    connection.release();
  }
}

async function login(req, res) {
  const validation = validateCredentials(req.body, false);
  if (validation.error) {
    return sendJson(res, 400, { status: "error", message: validation.error });
  }

  const [users] = await db.query(
    `
      SELECT user_id, name, email, password_hash
      FROM users
      WHERE email = ?
    `,
    [validation.value.email]
  );
  const storedUser = users[0];

  if (!storedUser) {
    return sendInvalidCredentials(res);
  }

  const passwordMatches = await bcrypt.compare(
    validation.value.password,
    storedUser.password_hash
  );

  if (!passwordMatches) {
    return sendInvalidCredentials(res);
  }

  const user = mapUser(storedUser);
  return sendJson(res, 200, {
    data: {
      token: createToken(storedUser),
      user,
    },
    message: "Logged in successfully.",
  });
}

function logout(req, res) {
  if (!requireUserId(req, res)) {
    return;
  }

  sendJson(res, 200, {
    message: "Logged out successfully.",
  });
}

async function getCurrentUser(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) {
    return;
  }

  const [users] = await db.query(
    `
      SELECT user_id, name, email
      FROM users
      WHERE user_id = ?
    `,
    [userId]
  );

  if (!users[0]) {
    return sendJson(res, 401, {
      status: "error",
      message: "The authenticated account no longer exists.",
    });
  }

  sendJson(res, 200, {
    data: {
      user: mapUser(users[0]),
    },
  });
}

function validateCredentials(body = {}, requireName) {
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (requireName && (name.length < 2 || name.length > 100)) {
    return { error: "Name must be between 2 and 100 characters." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    return { error: "A valid email address is required." };
  }

  if (password.length < 6 || password.length > 128) {
    return { error: "Password must be between 6 and 128 characters." };
  }

  return {
    value: {
      name,
      email,
      password,
    },
  };
}

function mapUser(user) {
  return {
    id: Number(user.user_id),
    name: user.name,
    email: user.email,
  };
}

function sendInvalidCredentials(res) {
  return sendJson(res, 401, {
    status: "error",
    message: "Invalid email or password.",
  });
}

module.exports = {
  getCurrentUser,
  login,
  logout,
  register,
};
