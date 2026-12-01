const test = require("node:test");
const assert = require("node:assert/strict");

const { createHccsCredentialMiddleware } = require("../index");

function createResponseRecorder() {
  const result = {
    statusCode: null,
    body: null,
  };
  const res = {
    status(code) {
      result.statusCode = code;
      return this;
    },
    send(message) {
      result.body = String(message);
      return this;
    },
  };
  return { res, result };
}

test("throws when hccsMeURL is missing", () => {
  assert.throws(() => createHccsCredentialMiddleware({}), /hccsMeURL is required/);
});

test("returns 401 when authorization header is missing", async () => {
  const middleware = createHccsCredentialMiddleware({ hccsMeURL: "http://example.test/me" });
  const { res, result } = createResponseRecorder();

  await middleware({ headers: {} }, res, () => {
    throw new Error("next should not be called");
  });

  assert.equal(result.statusCode, 401);
  assert.equal(result.body, "missing Authorization header");
});

test("calls next when credential is valid", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => new Response("ok", { status: 200 });

  try {
    const middleware = createHccsCredentialMiddleware({ hccsMeURL: "http://example.test/me" });
    const { res, result } = createResponseRecorder();
    let nextCalled = false;

    await middleware(
      { headers: { authorization: "Bearer valid-token" } },
      res,
      () => {
        nextCalled = true;
      }
    );

    assert.equal(nextCalled, true);
    assert.equal(result.statusCode, null);
  } finally {
    global.fetch = originalFetch;
  }
});

test("returns 401 for invalid credential status from HCCS", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => new Response("invalid", { status: 401 });

  try {
    const middleware = createHccsCredentialMiddleware({ hccsMeURL: "http://example.test/me" });
    const { res, result } = createResponseRecorder();

    await middleware(
      { headers: { authorization: "Bearer invalid-token" } },
      res,
      () => {
        throw new Error("next should not be called");
      }
    );

    assert.equal(result.statusCode, 401);
    assert.equal(result.body, "invalid credential");
  } finally {
    global.fetch = originalFetch;
  }
});

test("returns 502 for non-2xx HCCS response", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => new Response("error", { status: 500 });

  try {
    const middleware = createHccsCredentialMiddleware({ hccsMeURL: "http://example.test/me" });
    const { res, result } = createResponseRecorder();

    await middleware(
      { headers: { authorization: "Bearer token" } },
      res,
      () => {
        throw new Error("next should not be called");
      }
    );

    assert.equal(result.statusCode, 502);
    assert.equal(result.body, "hccs credential check failed");
  } finally {
    global.fetch = originalFetch;
  }
});
