import { findUrlScheme } from "../find-url-scheme"

describe("findUrlScheme", () => {
  it("finds a link's scheme, lowercase", () => {
    expect(findUrlScheme("https://example.com")).toBe("https")
    expect(findUrlScheme("MailTo:hello@example.com")).toBe("mailto")
    expect(findUrlScheme("sms:+48123456789")).toBe("sms")
  })

  it("finds none in a relative link, or before a colon that follows a path", () => {
    expect(findUrlScheme("/about")).toBeUndefined()
    expect(findUrlScheme("#top")).toBeUndefined()
    expect(findUrlScheme("about/page:2")).toBeUndefined()
    expect(findUrlScheme("1http:x")).toBeUndefined()
  })

  it("finds none when the link starts with a space or a control character", () => {
    expect(findUrlScheme(" javascript:alert(1)")).toBeUndefined()
    expect(findUrlScheme("\u0000javascript:alert(1)")).toBeUndefined()
  })
})
