# GitHub releases and Pages

VizePress distributes compiled alpha packages through [GitHub Releases](https://github.com/RemakeLive/vizepress/releases). npm installs the named `.tar.gz` asset directly. See [Create a site](README.md#create-a-site) or [Migrate a project](MIGRATION.md) for consumer instructions. Registry publishing and application deployment are separate decisions.

## Build a release locally

Use Node.js 26.15.0 and Bun 1.4.5 to match Actions. From a clean checkout, run the following commands.

```sh
bun ci
npm test
npm run release:pack
(cd release && sha256sum -c *.sha256)
```

The package version comes from `package.json`. The prepack hook checks types and builds the renderer. The release script renames the npm tarball, installs it alongside Vue in a fresh temporary project and builds a page using a TypeScript config. Only a passing archive and its checksum are copied into `release/`. npm may download dependencies for this installation. For the extended offline consumer suite, see [verification](README.md).

## Publish an archive

1. Set a new package version, update the versioned guide links and merge the reviewed changes into `main`.
2. Open [Release archive](https://github.com/RemakeLive/vizepress/actions/workflows/release.yml), select **Run workflow** and choose `main`. The workflow builds and tests the selected commit. A separate job checks the digest, creates the matching Git tag and publishes both assets. Versions containing a prerelease suffix are marked as prereleases.
3. Download both named assets and verify the checksum in a clean directory. Install the package using the instructions on the release page. Leave published tags and archives intact. Use a new version for corrections.

The release job has repository write access only during publication. The build job has read access. The package stays private in its manifest to prevent accidental registry publication.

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
