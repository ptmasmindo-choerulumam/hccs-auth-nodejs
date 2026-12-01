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

test("throws when page/app name is missing", () => {
  const previousPage = process.env.HCCS_PAGE_NAME;
  const previousApp = process.env.HCCS_APP_NAME;
  delete process.env.HCCS_PAGE_NAME;
  delete process.env.HCCS_APP_NAME;
  try {
    assert.throws(
      () => createHccsCredentialMiddleware({ hccsMeURL: "http://example.test/me" }),
      /pageName or appName is required/
    );
  } finally {
    if (previousPage === undefined) {
      delete process.env.HCCS_PAGE_NAME;
    } else {
      process.env.HCCS_PAGE_NAME = previousPage;
    }
    if (previousApp === undefined) {
      delete process.env.HCCS_APP_NAME;
    } else {
      process.env.HCCS_APP_NAME = previousApp;
    }
  }
});

test("returns 401 when authorization header is missing", async () => {
  const middleware = createHccsCredentialMiddleware({
    hccsMeURL: "http://example.test/me",
    pageName: "admin",
  });
  const { res, result } = createResponseRecorder();

  await middleware({ headers: {} }, res, () => {
    throw new Error("next should not be called");
  });

  assert.equal(result.statusCode, 401);
  assert.equal(result.body, "missing Authorization header");
});

test("calls next when credential is valid", async () => {
  const originalFetch = global.fetch;
  const calls = [];
  global.fetch = async (url) => {
    calls.push(String(url));
    return new Response("ok", { status: 200 });
  };

  try {
    const middleware = createHccsCredentialMiddleware({
      hccsMeURL: "http://example.test/api/auth/me",
      pageName: "admin",
    });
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
    assert.equal(calls.length, 2);
    assert.equal(calls[0], "http://example.test/api/auth/me");
    assert.equal(calls[1], "http://example.test/api/auth/has-access-to-page?page=admin");
  } finally {
    global.fetch = originalFetch;
  }
});

test("returns 401 for invalid credential status from HCCS", async () => {
  const originalFetch = global.fetch;
  let callCount = 0;
  global.fetch = async () => {
    callCount += 1;
    return new Response("invalid", { status: 401 });
  };

  try {
    const middleware = createHccsCredentialMiddleware({
      hccsMeURL: "http://example.test/me",
      pageName: "admin",
    });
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
    assert.equal(callCount, 1);
  } finally {
    global.fetch = originalFetch;
  }
});

test("returns 502 for non-2xx HCCS response", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => new Response("error", { status: 500 });

  try {
    const middleware = createHccsCredentialMiddleware({
      hccsMeURL: "http://example.test/me",
      pageName: "admin",
    });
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

test("returns 403 when page access is denied", async () => {
  const originalFetch = global.fetch;
  let callCount = 0;
  global.fetch = async (_url) => {
    callCount += 1;
    if (callCount === 1) {
      return new Response("ok", { status: 200 });
    }
    return new Response("unauthorized", { status: 422 });
  };

  try {
    const middleware = createHccsCredentialMiddleware({
      hccsMeURL: "http://example.test/api/auth/me",
      pageName: "admin",
    });
    const { res, result } = createResponseRecorder();

    await middleware(
      { headers: { authorization: "Bearer token" } },
      res,
      () => {
        throw new Error("next should not be called");
      }
    );

    assert.equal(result.statusCode, 403);
    assert.equal(result.body, "unauthorized page access");
    assert.equal(callCount, 2);
  } finally {
    global.fetch = originalFetch;
  }
});
