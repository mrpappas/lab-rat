/** The form an address is looked up in: decoded, and without a slash at the end. Used by the build and the helper. */
export function keyOf(path: string): string {
  let p = path
  try {
    p = decodeURIComponent(path)
  } catch {
    // a broken percent sign: look the address up as it was written
  }
  return p.length > 1 ? p.replace(/\/+$/, "") : p
}
