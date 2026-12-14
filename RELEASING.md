# Releases and Pages

VizePress distributes compiled alpha packages through [GitHub Releases](https://github.com/RemakeLive/vizepress/releases). npm installs the named `.tar.gz` asset directly. See [Create a site](README.md#create-a-site) or [Migrate a project](MIGRATION.md) for consumer instructions. Registry publishing and application deployment are separate from the GitHub archive workflow.

## Build a release locally

Use Node.js 26.15.0 and Bun 1.4.5 to match Actions. From a clean checkout, run the following commands.

```sh
bun ci
npm test
npx --no-install playwright install --only-shell chromium
npm run release:pack
(cd release && sha256sum -c *.sha256)
```

The prepack hook checks types and builds the renderer. The release script verifies a clean npm install, then runs the five packed consumers (including the legacy alias and Chromium) against that same archive. It checks the SHA-256 before and after the tests and writes only a passing candidate to `release/`. The GitHub packaging job also checks a clean install and build on Node.js 22.18.0 before handing the same bytes to the publisher.

## Publish an archive

1. Set a new package version and merge the reviewed changes into `main`. Update the guide links when the new archive is available.
2. Open [Release archive](https://github.com/RemakeLive/vizepress/actions/workflows/release.yml), select **Run workflow** and choose `main`. The workflow builds and tests the selected commit. A separate job checks the digest, creates the matching Git tag and publishes both assets. Versions containing a prerelease suffix are marked as prereleases.
3. Download both named assets and verify the checksum in a clean directory. Install the package using the instructions on the release page. Leave published tags and archives intact. Use a new version for corrections.

The release job has repository write access only during GitHub publication. The packaging and pull request workflows have read access only.

## Publish the first npm prerelease

Wait for the release PR to pass both Node jobs. Use the reviewed candidate from the release workflow, not a new pack from a source checkout. Verify access to the `remakelive` npm organization and use an account with 2FA enabled. From the directory containing the candidate and its checksum:

```sh
npm whoami --registry=https://registry.npmjs.org
sha256sum -c remakelive-vizepress-0.1.0-alpha.1.tar.gz.sha256
npm publish ./remakelive-vizepress-0.1.0-alpha.1.tar.gz --registry=https://registry.npmjs.org --access public --tag next
npm view @remakelive/vizepress@next version dist.integrity --registry=https://registry.npmjs.org
```

Install `@remakelive/vizepress@next` in a new project to verify the registry release. Leave `latest` for a stable release. Do not republish the original GitHub alpha or move its tag. Once the package exists, configure [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) only when the separate, manually dispatched npm workflow and its next version are ready.

## Deploy the documentation and demo

[Documentation and live demo](https://github.com/RemakeLive/vizepress/actions/workflows/pages.yml) runs on pushes to `main` and accepts manual runs on that branch. Enable **GitHub Actions** as the Pages source. The workflow builds the showcase under `/vizepress/`, checks it with Chromium, and deploys only the generated site. The [documentation](https://remakelive.github.io/vizepress/) and [interactive Vue example](https://remakelive.github.io/vizepress/guide/vue#props-and-slots) share that deployment.

To reproduce the site locally, install the locked dependencies and Chromium, then run the following commands in a POSIX shell.

```sh
export VIZEPRESS_BASE=/vizepress/
npm run build
node dist/cli.js build examples/showcase
node tests/browser.ts chromium
node dist/cli.js preview examples/showcase
```

Check the demo after a direct reload and search for `slots`. To restore a previous site, revert the relevant change on `main` and let the Pages workflow rebuild. This leaves the release archives intact.
