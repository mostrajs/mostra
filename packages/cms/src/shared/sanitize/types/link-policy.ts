/** Which links a field takes: the schemes before `:`, and whether a link may be relative to the site. */
export type LinkPolicy = {
  /** The schemes, lowercase and without `:`, such as `https` or `mailto`. */
  protocols: string[]
  /** Whether a link may start with `/`, `#` or `?`. */
  relative: boolean
}
