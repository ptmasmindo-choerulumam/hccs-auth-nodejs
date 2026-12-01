function createHccsCredentialMiddleware(config = {}) {
  const hccsMeURL = String(config.hccsMeURL || "").trim();
  if (!hccsMeURL) {
    throw new Error("hccsMeURL is required");
  }
  const hccsHasAccessURL = String(
    config.hccsHasAccessURL ||
      process.env.HCCS_HAS_ACCESS_URL ||
      hccsMeURL.replace(/\/auth\/me\/?$/, "/auth/has-access-to-page")
  ).trim();
  const pageName = String(config.pageName || process.env.HCCS_PAGE_NAME || process.env.HCCS_APP_NAME || "").trim();
  if (!pageName) {
    throw new Error("pageName or appName is required via config/pageName or env HCCS_PAGE_NAME/HCCS_APP_NAME");
  }

  const timeoutMs = Number(config.timeoutMs || 10000);
  const hasAccessRequestURL = new URL(hccsHasAccessURL);
  hasAccessRequestURL.searchParams.set("page", pageName);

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

      const accessResponse = await fetch(hasAccessRequestURL.toString(), {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
        },
        signal: controller.signal,
      });

      if (accessResponse.status === 401 || accessResponse.status === 403) {
        res.status(401).send("invalid credential");
        return;
      }

      if (accessResponse.status === 422) {
        res.status(403).send("unauthorized page access");
        return;
      }

      if (accessResponse.status < 200 || accessResponse.status >= 300) {
        res.status(502).send("hccs page access check failed");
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
