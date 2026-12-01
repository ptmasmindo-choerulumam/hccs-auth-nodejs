# hccs-auth-nodejs

Middleware validasi credential HCCS untuk Node.js.

## Contoh pakai (Express)

```js
const express = require("express");
const { createHccsCredentialMiddleware } = require("@awakmas/hccs-auth-nodejs");

const app = express();

// .env (lihat .env.example):
// HCCS_PAGE_NAME=admin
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

## GitHub Action publish npm

Workflow: [.github/workflows/publish-npm.yml](/home/choerulumam/awakmas-project/libs/hccs-auth-nodejs/.github/workflows/publish-npm.yml)

Set repository secret:
- `NPM_TOKEN`

Publish akan jalan saat push tag `v*` (contoh: `v0.1.1`) atau manual `workflow_dispatch`.
