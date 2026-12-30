// The workspace owns the subdomain. Display names can change without breaking links.
export function localWorkspace() {
  return (
    typeof window !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
  )
}

export function profileHost() {
  if (!localWorkspace()) return 'abio.site'
  return 'localhost' + (window.location.port ? ':' + window.location.port : '')
}

export function profileUrl(domain: string, handle: string) {
  const protocol = localWorkspace() ? window.location.protocol : 'https:'
  const slug = domain.trim().toLowerCase()
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) return ''
  return protocol + '//' + slug + '.' + profileHost() + '/' + encodeURIComponent(handle)
}