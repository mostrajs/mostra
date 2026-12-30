import {
  buildPendingMediaValue,
  isPendingMediaValue,
} from "../pending-media-value"

describe("buildPendingMediaValue", () => {
  it("gives each chosen file a value of its own", () => {
    expect(buildPendingMediaValue()).not.toBe(buildPendingMediaValue())
  })

  it("works without crypto.randomUUID, which a page opened over HTTP by an IP address does not have", () => {
    const { randomUUID } = crypto
    Object.defineProperty(crypto, "randomUUID", {
      value: undefined,
      configurable: true,
      writable: true,
    })

    try {
      expect(isPendingMediaValue(buildPendingMediaValue())).toBe(true)
    } finally {
      Object.defineProperty(crypto, "randomUUID", {
        value: randomUUID,
        configurable: true,
        writable: true,
      })
    }
  })
})

describe("isPendingMediaValue", () => {
  it("accepts the value made for a chosen file", () => {
    expect(isPendingMediaValue(buildPendingMediaValue())).toBe(true)
  })

  it("refuses a text that only starts with the prefix or contains a chosen file's value", () => {
    expect(isPendingMediaValue("pending: legal review")).toBe(false)
    expect(isPendingMediaValue("pending:")).toBe(false)
    expect(isPendingMediaValue(`${buildPendingMediaValue()} and more`)).toBe(
      false
    )
  })

  it("refuses a stored value, an empty one and one that is not a text", () => {
    for (const value of ["cover.png", "", null, undefined, 0, []]) {
      expect(isPendingMediaValue(value)).toBe(false)
    }
  })
})
