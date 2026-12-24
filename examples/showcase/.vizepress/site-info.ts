// Single source for the version shown on the site. It mirrors the `version`
// field of the repository root package.json; update this value when the
// package version changes. The nav badge, hero chips and release link read it
// from here, so config.ts never repeats the literal.
export const SITE_VERSION = '0.1.0-alpha.1'
export const SITE_RELEASE_LABEL = `v${SITE_VERSION}`
export const REPO_URL = 'https://github.com/RemakeLive/vizepress'
export const RELEASE_URL = `${REPO_URL}/releases/download/v${SITE_VERSION}/remakelive-vizepress-${SITE_VERSION}.tar.gz`
