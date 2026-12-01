function createHccsCredentialMiddleware(config = {}) {
  const hccsMeURL = String(config.hccsMeURL || "").trim();
  if (!hccsMeURL) {
    throw new Error("hccsMeURL is required");
  }

  const timeoutMs = Number(config.timeoutMs || 10000);

  return async function hccsCredentialMiddleware(req, res, next) {
    const authHeader = String(req.headers?.authorization || "").trim();
    if (!authHeader) {
      res.status(401).send("missing Authorization header");
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(hccsMeURL, {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
        },
        signal: controller.signal,
      });

      if (response.status === 401 || response.status === 403) {
        res.status(401).send("invalid credential");
        return;
      }

      if (response.status < 200 || response.status >= 300) {
        res.status(502).send("hccs credential check failed");
        return;
      }

      next();
    } catch (error) {
      res.status(502).send("failed to validate credential with hccs");
    } finally {
      clearTimeout(timeoutId);
    }
  };
}

module.exports = {
  createHccsCredentialMiddleware,
};
