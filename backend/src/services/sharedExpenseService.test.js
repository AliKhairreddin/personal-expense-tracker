const assert = require("node:assert/strict");
const test = require("node:test");
const {
  listSharedExpenses,
  createSharedExpense,
  updateMember,
  deleteSharedExpense,
} = require("./sharedExpenseService");

test("listSharedExpenses maps expenses and nests their members", async () => {
  const db = createDatabaseStub([
    [[
      {
        shared_expense_id: 4,
        title: "Apartment utilities",
        total_amount: "180.00",
        description: "June utilities",
        expense_date: "2026-07-10",
      },
      {
        shared_expense_id: 2,
        title: "Road trip gas",
        total_amount: "120.00",
        description: null,
        expense_date: "2026-07-01",
      },
    ]],
    [[
      {
        shared_member_id: 7,
        shared_expense_id: 4,
        member_name: "Alex",
        amount_owed: "60.00",
        paid_status: 1,
      },
      {
        shared_member_id: 8,
        shared_expense_id: 4,
        member_name: "Sam",
        amount_owed: "60.00",
        paid_status: 0,
      },
    ]],
  ]);

  const expenses = await listSharedExpenses(db, 1);

  assert.equal(expenses.length, 2);
  assert.deepEqual(expenses[0], {
    id: 4,
    title: "Apartment utilities",
    totalAmount: 180,
    description: "June utilities",
    date: "2026-07-10",
    members: [
      { id: 7, name: "Alex", share: 60, paid: true },
      { id: 8, name: "Sam", share: 60, paid: false },
    ],
  });
  assert.deepEqual(expenses[1].members, []);
  assert.deepEqual(db.parameters, [[1], [4, 2]]);
});

test("createSharedExpense returns the newly created database record", async () => {
  const db = createDatabaseStub([
    [{ insertId: 9 }],
    [[
      {
        shared_expense_id: 9,
        title: "Team dinner",
        total_amount: "240.00",
        description: "End-of-term dinner",
        expense_date: "2026-07-25",
      },
    ]],
    [[]],
  ]);

  const expense = await createSharedExpense(db, 1, {
    title: "Team dinner",
    totalAmount: 240,
    description: "End-of-term dinner",
    date: "2026-07-25",
  });

  assert.equal(expense.id, 9);
  assert.equal(expense.totalAmount, 240);
  assert.deepEqual(expense.members, []);
  assert.deepEqual(db.parameters[0], [
    1,
    "Team dinner",
    240,
    "End-of-term dinner",
    "2026-07-25",
  ]);
});

test("updateMember only returns members owned by the requested user", async () => {
  const db = createDatabaseStub([
    [{ affectedRows: 1 }],
    [[
      {
        shared_member_id: 3,
        member_name: "Jordan",
        amount_owed: "75.50",
        paid_status: 1,
      },
    ]],
  ]);

  const member = await updateMember(db, 1, 6, 3, {
    name: "Jordan",
    share: 75.5,
    paid: true,
  });

  assert.deepEqual(member, {
    id: 3,
    name: "Jordan",
    share: 75.5,
    paid: true,
  });
  assert.deepEqual(db.parameters[0], ["Jordan", 75.5, true, 3, 6, 1]);
  assert.deepEqual(db.parameters[1], [3, 6, 1]);
});

test("deleteSharedExpense removes members before their parent expense", async () => {
  const db = createDatabaseStub([
    [{ affectedRows: 2 }],
    [{ affectedRows: 1 }],
  ]);

  const deleted = await deleteSharedExpense(db, 1, 5);

  assert.equal(deleted, true);
  assert.match(db.queries[0], /DELETE FROM shared_expense_members/);
  assert.match(db.queries[1], /DELETE FROM shared_expenses/);
  assert.deepEqual(db.parameters, [[5, 1], [5, 1]]);
});

function createDatabaseStub(results) {
  let queryIndex = 0;

  return {
    queries: [],
    parameters: [],
    async query(query, parameters) {
      this.queries.push(query);
      this.parameters.push(parameters);
      const result = results[queryIndex];
      queryIndex += 1;
      return result;
    },
  };
}
