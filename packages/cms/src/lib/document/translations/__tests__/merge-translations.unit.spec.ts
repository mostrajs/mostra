import { mergeTranslations } from "../merge-translations"

describe("mergeTranslations", () => {
  it("lays the save over the start by row and by field, keeping what it leaves out", () => {
    const start = {
      tpost_1: { title: "Suppe", excerpt: "Heiß" },
      tcard_1: { title: "Karte" },
    }
    const submitted = {
      tpost_1: { title: "Eintopf" },
      tcard_2: { title: "Neue Karte" },
    }

    expect(mergeTranslations(start, submitted)).toEqual({
      tpost_1: { title: "Eintopf", excerpt: "Heiß" },
      tcard_1: { title: "Karte" },
      tcard_2: { title: "Neue Karte" },
    })
  })

  it("leaves the start untouched", () => {
    const start = { tpost_1: { title: "Suppe" } }

    mergeTranslations(start, { tpost_1: { title: "Eintopf" } })

    expect(start).toEqual({ tpost_1: { title: "Suppe" } })
  })
})
