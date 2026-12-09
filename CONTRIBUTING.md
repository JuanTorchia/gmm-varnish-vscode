# Contributing

Use Node.js 24 or newer.

```sh
npm ci
npm ci --prefix client
npm ci --prefix server
npm test
npm run compile
npm run build
npm run docs:settings:check
xvfb-run -a npm run test:integration
```

Open a pull request with tests for behavior changes. Documentation examples belong in `examples/` and must be exercised by the extension-host integration suite. Commit messages use the imperative mood.
