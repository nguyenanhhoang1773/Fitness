export function normalizeImageUrl(value?: string | null): string | null {
  if (!value) return null

  let url = String(value).trim()
  if (!url) return null

  url = url.replace(/^['"]|['"]$/g, '')

  if (url.startsWith('//')) url = `https:${url}`
  else if (/^res\.cloudinary\.com\//i.test(url)) url = `https://${url}`

  if (/^http:\/\/res\.cloudinary\.com\//i.test(url)) {
    url = url.replace(/^http:\/\//i, 'https://')
  }

  if (!/^https?:\/\//i.test(url)) return null

  if (/res\.cloudinary\.com\/demo\/image\/upload\/.*\/samples\/food\/spices\.jpg/i.test(url)) {
    return null
  }

  if (/res\.cloudinary\.com\//i.test(url)) {
    url = url.replace(/\/f_auto,?/i, '/').replace(/,f_auto(?=\/)/i, '')
  }

  return encodeURI(url)
}
