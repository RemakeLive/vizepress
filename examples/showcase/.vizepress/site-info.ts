// Single source for the version shown on the site. It mirrors the `version`
// field of the repository root package.json; update this value when the
// package version changes. The migration snippet and the release link read it
// from here, so the literal never repeats.
export const SITE_VERSION = '0.1.0-alpha.1'
export const REPO_URL = 'https://github.com/RemakeLive/vizepress'
export const RELEASE_URL = `${REPO_URL}/releases/download/v${SITE_VERSION}/remakelive-vizepress-${SITE_VERSION}.tar.gz`
