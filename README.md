# hccs-auth-nodejs

Middleware validasi credential HCCS untuk Node.js.

## Contoh pakai (Express)

```js
const express = require("express");
const { createHccsCredentialMiddleware } = require("@awakmas/hccs-auth-nodejs");

const app = express();
app.use(
  createHccsCredentialMiddleware({
    hccsMeURL: "http://api/api/auth/me",
    timeoutMs: 10000,
  })
);
```

## Unit test

```bash
npm test
```
