export function routeParam(params: Record<string, string>, key: string) {
  const value = params?.[key]
  if (
    typeof value !== 'string' || !value || value === '.' || value === '..' ||
    /[\\/:\x00-\x1f\x7f]/.test(value)
  ) throw Error('Invalid dynamic route parameter: ' + key)
  return value
}
