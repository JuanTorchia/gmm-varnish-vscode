# Release policy

Publishing is tag-driven. Improvements accumulate on [`main`](https://github.com/JuanTorchia/gmm-varnish-vscode/commits/main) and remain under [`Unreleased`](../CHANGELOG.md#unreleased) until a stable release is prepared. Merging a change does not publish it.

## Stable cadence

- Publish at most one stable version per week, on Monday.
- Before tagging, require successful [CI](../.github/workflows/ci.yml) and [CodeQL](../.github/workflows/codeql.yml) results for the commit that will be tagged. Also require passing [upstream corpus tests](../test/corpus.test.js) and a manually triggered [VMOD catalog drift](../.github/workflows/catalog-drift.yml) run for that commit.
- Only a fix for a disclosed CVE or a critical crash that prevents normal use may bypass the cadence. Record the reason, affected versions, completed checks, and any omitted checks in `CHANGELOG.md` and the GitHub release notes.
- No pre-release channel is currently configured. The publish workflows react to `v*.*.*` tags and have no pre-release-specific path. If a pre-release channel is added, document its registry locations and promotion criteria here and in the README before using it.

The [CI workflow](../.github/workflows/ci.yml) runs on pull requests and pushes to `main` across Linux, Windows, and macOS. It installs locked dependencies, lints, checks generated settings documentation, type-checks, audits all three npm manifests, runs unit tests, builds, packages, and inspects the VSIX. The unit suite includes the pinned Varnish Cache and Vinyl Cache [corpus tests](../test/corpus.test.js). Linux also compiles [test programs](../test/fixtures/varnishd-9) with `varnishd` from the official `varnish` 9.0 and 9.1 Docker images (`npm run varnishd:check`) and runs integration tests on the minimum supported and latest stable VS Code versions.

[CodeQL](../.github/workflows/codeql.yml) analyzes JavaScript and TypeScript on pull requests, pushes to `main`, and a weekly schedule. [Dependency review](../.github/workflows/dependency-review.yml) checks dependency changes in pull requests. The weekly and manually runnable [VMOD catalog drift workflow](../.github/workflows/catalog-drift.yml) compares the generated VMOD catalog, built-in subroutines, and return actions with their pinned upstream sources, and reports when a newer Varnish Cache or Vinyl Cache release is available.

The [GitHub releases page](https://github.com/JuanTorchia/gmm-varnish-vscode/releases) is the public stable history. Contributors follow [CONTRIBUTING.md](../CONTRIBUTING.md), and vulnerability reports follow [SECURITY.md](../SECURITY.md).

## Reproduce the checks

Use Node.js 24 and the committed lockfiles to run the checks used by CI:

```bash
npm ci
npm ci --prefix client
npm ci --prefix server
npm run lint
npm run docs:settings:check
npm run compile
npm test
npm run build
npm audit --audit-level=high
npm audit --audit-level=high --prefix client
npm audit --audit-level=high --prefix server
VSCODE_VERSION=1.110.0 xvfb-run -a npm run test:integration
VSCODE_VERSION=stable xvfb-run -a npm run test:integration
npm run package
npm run package:check
```

With network access, run the upstream checks with:

```bash
npm run vmods:check
npm run builtins:check
```

Before a stable release, trigger the drift workflow on `main` and retain its public run URL. Do not merge another commit between this run and tagging:

```bash
gh workflow run catalog-drift.yml --ref main
gh run list --workflow catalog-drift.yml --branch main --limit 1
```

## Stable release procedure

1. Confirm it is Monday and no stable version has been published that week. For an emergency exception, prepare the required public record before continuing.
2. Move the relevant `Unreleased` notes in `CHANGELOG.md` under the new version and update the manifest version. Keep the tag and manifest version identical.
3. Merge the release preparation to `main` only after its pull request checks pass.
4. On the exact `main` commit to tag, confirm CI, CodeQL, and the corpus tests succeeded, trigger VMOD catalog drift, and confirm both upstream checks passed.
5. Push the `vX.Y.Z` tag for that commit. Do not publish from a local machine.

[`publish.yml`](../.github/workflows/publish.yml) publishes the tagged version to the VS Code Marketplace and creates or updates its GitHub release. [`publish-openvsx.yml`](../.github/workflows/publish-openvsx.yml) publishes the tagged version to Open VSX. Both workflows rebuild, test, package, and inspect the extension before their publishing steps.
