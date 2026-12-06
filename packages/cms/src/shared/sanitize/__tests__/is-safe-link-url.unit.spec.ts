import { isSafeLinkUrl } from "../is-safe-link-url"

describe("isSafeLinkUrl", () => {
  it.each([
    ["https://example.com/page?ref=1"],
    ["http://example.com"],
    ["mailto:hello@example.com"],
    ["tel:+48123456789"],
    ["sms:+48123456789"],
    ["/about"],
    ["?page=2"],
    ["#top"],
    ["#"],
  ])("takes %s, whatever a field's policy allows", (url) => {
    expect(isSafeLinkUrl(url)).toBe(true)
  })

  it.each([
    ["javascript:alert(1)"],
    ["JaVaScRiPt:alert(1)"],
    ["data:text/html,<script>alert(1)</script>"],
    ["vbscript:msgbox(1)"],
  ])("refuses %s, a scheme that runs code or embeds content", (url) => {
    expect(isSafeLinkUrl(url)).toBe(false)
  })

  it.each([
    [""],
    [" javascript:alert(1)"],
    ["\u0000javascript:alert(1)"],
    ["java\tscript:alert(1)"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["https://exa mple.com"],
    ["https:"],
    ["about"],
  ])("refuses %j, which breaks the shape every policy shares", (url) => {
    expect(isSafeLinkUrl(url)).toBe(false)
  })
})
