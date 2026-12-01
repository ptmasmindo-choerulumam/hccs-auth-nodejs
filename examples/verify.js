const { createHccsCredentialMiddleware } = require("../index");

process.env.HCCS_PAGE_NAME = "admin";

const middleware = createHccsCredentialMiddleware({
  hccsMeURL: "http://mock-hccs:8080/api/auth/me",
  timeoutMs: 3000,
});

function runMiddleware(authHeader) {
  return new Promise((resolve) => {
    const req = {
      headers: {
        authorization: authHeader,
      },
    };

    const result = {
      statusCode: 0,
      body: "",
      nextCalled: false,
    };

    const res = {
      status(code) {
        result.statusCode = code;
        return this;
      },
      send(message) {
        result.body = String(message);
        resolve(result);
      },
    };

    middleware(req, res, () => {
      result.nextCalled = true;
      resolve(result);
    });
  });
}

async function main() {
  const success = await runMiddleware("Bearer valid-token");
  if (!success.nextCalled) {
    throw new Error("expected valid token to call next()");
  }

  const failure = await runMiddleware("Bearer invalid-token");
  if (failure.statusCode !== 401) {
    throw new Error(`expected status 401, got ${failure.statusCode}`);
  }

  process.stdout.write("nodejs auth middleware verified\n");
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
