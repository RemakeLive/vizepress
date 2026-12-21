export function routeParam(params: Record<string, string>, key: string) {
  const value = params?.[key]
  if (
    typeof value !== 'string' || !value || value === '.' || value === '..' ||
    /[\\/:\0]/.test(value)
  ) throw Error('Invalid dynamic route parameter: ' + key)
  return value
}
