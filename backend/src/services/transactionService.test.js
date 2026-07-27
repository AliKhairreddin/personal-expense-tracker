const assert = require("node:assert/strict");
const test = require("node:test");
const {
  categoryMatchesType,
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} = require("./transactionService");

test("listTransactions applies filters while keeping the query user-scoped", async () => {
  const db = createDatabaseStub([
    [[{
      transaction_id: 8,
      category_id: 3,
      amount: "42.75",
      transaction_type: "expense",
      description: "Groceries",
      transaction_date: "2026-07-16",
    }]],
  ]);

  const transactions = await listTransactions(db, 6, {
    type: "expense",
    categoryId: 3,
    dateFrom: "2026-07-01",
    dateTo: "2026-07-31",
    search: "GROC",
  });

  assert.deepEqual(transactions[0], {
    id: 8,
    categoryId: 3,
    amount: 42.75,
    type: "expense",
    description: "Groceries",
    date: "2026-07-16",
  });
  assert.deepEqual(db.parameters[0], [
    6,
    "expense",
    3,
    "2026-07-01",
    "2026-07-31",
    "%groc%",
  ]);
  assert.match(db.queries[0], /transactions\.user_id = \?/);
});

test("createTransaction stores the authenticated user and returns the new record", async () => {
  const db = createDatabaseStub([
    [{ insertId: 14 }],
    [[{
      transaction_id: 14,
      category_id: 4,
      amount: "19.50",
      transaction_type: "expense",
      description: "Lunch",
      transaction_date: "2026-07-20",
    }]],
  ]);

  const transaction = await createTransaction(db, 2, {
    categoryId: 4,
    amount: 19.5,
    type: "expense",
    description: "Lunch",
    date: "2026-07-20",
  });

  assert.equal(transaction.id, 14);
  assert.deepEqual(db.parameters[0], [
    2,
    4,
    19.5,
    "expense",
    "Lunch",
    "2026-07-20",
  ]);
  assert.deepEqual(db.parameters[1], [14, 2]);
});

test("update and delete cannot affect another user's transaction", async () => {
  const db = createDatabaseStub([
    [{ affectedRows: 0 }],
    [{ affectedRows: 0 }],
  ]);
  const data = {
    categoryId: 1,
    amount: 10,
    type: "expense",
    description: "",
    date: "2026-07-21",
  };

  assert.equal(await updateTransaction(db, 9, 100, data), null);
  assert.equal(await deleteTransaction(db, 9, 100), false);
  assert.deepEqual(db.parameters[0].slice(-2), [100, 9]);
  assert.deepEqual(db.parameters[1], [100, 9]);
});

test("categoryMatchesType checks category ownership and transaction type", async () => {
  const db = createDatabaseStub([
    [[{ category_id: 2 }]],
  ]);

  assert.equal(await categoryMatchesType(db, 7, 2, "income"), true);
  assert.deepEqual(db.parameters[0], [2, 7, "income"]);
});

function createDatabaseStub(results) {
  let queryIndex = 0;

  return {
    queries: [],
    parameters: [],
    async query(query, parameters) {
      this.queries.push(query);
      this.parameters.push(parameters);
      return results[queryIndex++];
    },
  };
}
