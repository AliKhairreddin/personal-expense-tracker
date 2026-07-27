const assert = require("node:assert/strict");
const test = require("node:test");
const {
  createBudget,
  deleteBudget,
  expenseCategoryBelongsToUser,
  listBudgets,
  mapBudget,
  updateBudget,
} = require("./budgetService");

test("mapBudget calculates spending, remaining amount, and percentage", () => {
  const budget = mapBudget({
    budget_id: 5,
    category_id: 2,
    category_name: "Food",
    category_type: "expense",
    budget_amount: "400.00",
    spent: "125.50",
    start_date: "2026-07-01",
    end_date: "2026-07-31",
  });

  assert.deepEqual(
    { ...budget, percentUsed: undefined },
    {
    id: 5,
    categoryId: 2,
    categoryName: "Food",
    categoryType: "expense",
    limit: 400,
    spent: 125.5,
    remaining: 274.5,
    percentUsed: undefined,
    startDate: "2026-07-01",
    endDate: "2026-07-31",
    }
  );
  assert.ok(Math.abs(budget.percentUsed - 31.375) < Number.EPSILON * 100);
});

test("listBudgets scopes spending calculations to the authenticated user", async () => {
  const db = createDatabaseStub([
    [[{
      budget_id: 3,
      category_id: null,
      category_name: "Overall budget",
      category_type: "expense",
      budget_amount: "1000.00",
      spent: "210.00",
      start_date: "2026-07-01",
      end_date: "2026-07-31",
    }]],
  ]);

  const budgets = await listBudgets(db, 11);

  assert.equal(budgets[0].remaining, 790);
  assert.deepEqual(db.parameters[0], [11]);
  assert.match(db.queries[0], /transactions\.user_id = budgets\.user_id/);
  assert.match(db.queries[0], /budgets\.user_id = \?/);
});

test("createBudget returns the stored budget for the same user", async () => {
  const db = createDatabaseStub([
    [{ insertId: 6 }],
    [[{
      budget_id: 6,
      category_id: 4,
      category_name: "Travel",
      category_type: "expense",
      budget_amount: "500.00",
      spent: "0.00",
      start_date: "2026-08-01",
      end_date: "2026-08-31",
    }]],
  ]);

  const budget = await createBudget(db, 3, {
    categoryId: 4,
    limit: 500,
    startDate: "2026-08-01",
    endDate: "2026-08-31",
  });

  assert.equal(budget.id, 6);
  assert.deepEqual(db.parameters[0], [
    3,
    4,
    500,
    "2026-08-01",
    "2026-08-31",
  ]);
  assert.deepEqual(db.parameters[1], [6, 3]);
});

test("update and delete cannot affect another user's budget", async () => {
  const db = createDatabaseStub([
    [{ affectedRows: 0 }],
    [{ affectedRows: 0 }],
  ]);
  const data = {
    categoryId: null,
    limit: 300,
    startDate: "2026-07-01",
    endDate: "2026-07-31",
  };

  assert.equal(await updateBudget(db, 4, 99, data), null);
  assert.equal(await deleteBudget(db, 4, 99), false);
  assert.deepEqual(db.parameters[0].slice(-2), [99, 4]);
  assert.deepEqual(db.parameters[1], [99, 4]);
});

test("expenseCategoryBelongsToUser accepts overall budgets and checks category ownership", async () => {
  const db = createDatabaseStub([
    [[{ category_id: 7 }]],
  ]);

  assert.equal(await expenseCategoryBelongsToUser(db, 2, null), true);
  assert.equal(await expenseCategoryBelongsToUser(db, 2, 7), true);
  assert.deepEqual(db.parameters[0], [7, 2]);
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
