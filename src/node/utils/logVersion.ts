import c from 'picocolors'
import { version as viteVersion, type Logger } from 'vite'

import { createRequire } from 'node:module'
const { version }: { version: string } = createRequire(import.meta.url)(
  '../../../package.json',
)

export function logVersion(logger: Logger) {
  logger.info(
    `\n  ${c.green(`${c.bold('vizepress')} ${version}`)}  ${c.gray(`(using vite ${viteVersion})`)}\n`,
    { clear: !logger.hasWarned },
  )
}
