import { isPublicUrl } from "../is-public-url"

describe("isPublicUrl", () => {
  it.each([
    "https://cdn.example.com",
    "http://localhost:9000/static/",
    (encodedKey: string) => encodedKey,
  ])("accepts %p", (value) => {
    expect(isPublicUrl(value)).toBe(true)
  })

  it.each([
    3,
    "",
    "cdn.example.com",
    "/static",
    "ftp://cdn.example.com",
    "https://cdn.example.com?v=1",
    "https://cdn.example.com#top",
  ])("refuses %p", (value) => {
    expect(isPublicUrl(value)).toBe(false)
  })
})
