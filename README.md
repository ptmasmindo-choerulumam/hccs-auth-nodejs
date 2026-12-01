# hccs-auth-nodejs

Middleware validasi credential HCCS untuk Node.js.

## Contoh pakai (Express)

```js
const express = require("express");
const { createHccsCredentialMiddleware } = require("@awakmas/hccs-auth-nodejs");

const app = express();

// .env (lihat .env.example):
// HCCS_PAGE_NAME=admin
// atau
// HCCS_APP_NAME=admin
app.use(
  createHccsCredentialMiddleware({
    hccsMeURL: "http://api/api/auth/me",
    // optional: default derive dari hccsMeURL -> /api/auth/has-access-to-page
    // hccsHasAccessURL: "http://api/api/auth/has-access-to-page",
    timeoutMs: 10000,
  })
);
```

## Unit test

```bash
npm test
```
