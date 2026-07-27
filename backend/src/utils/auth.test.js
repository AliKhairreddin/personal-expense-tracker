const assert = require("node:assert/strict");
const test = require("node:test");
const {
  attachAuthenticatedUser,
  createToken,
  requireUserId,
} = require("./auth");

test("createToken and attachAuthenticatedUser preserve the authenticated account", () => {
  const token = createToken({
    id: 12,
    email: "member@example.com",
  });
  const req = {
    headers: {
      authorization: `Bearer ${token}`,
    },
  };

  attachAuthenticatedUser(req);

  assert.deepEqual(req.user, {
    id: 12,
    email: "member@example.com",
  });
});

test("attachAuthenticatedUser rejects invalid bearer tokens", () => {
  const req = {
    headers: {
      authorization: "Bearer invalid-token",
    },
  };

  attachAuthenticatedUser(req);

  assert.equal(req.user, null);
});

test("requireUserId returns 401 when no user is authenticated", () => {
  const response = createResponseStub();

  const userId = requireUserId({ user: null }, response);

  assert.equal(userId, null);
  assert.equal(response.statusCode, 401);
  assert.deepEqual(JSON.parse(response.body), {
    status: "error",
    message: "Authentication is required.",
  });
});

function createResponseStub() {
  return {
    statusCode: null,
    body: "",
    writeHead(statusCode) {
      this.statusCode = statusCode;
    },
    end(body) {
      this.body = body;
    },
  };
}
