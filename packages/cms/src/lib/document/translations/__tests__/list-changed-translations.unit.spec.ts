import { listChangedTranslations } from "../list-changed-translations"

describe("listChangedTranslations", () => {
  it("names each changed field as its row id and its name", () => {
    const snapshot = {
      tpost_1: { title: "Eintopf", excerpt: "Heiß" },
      tcard_1: { title: "Karte" },
    }
    const previous = {
      tpost_1: { title: "Suppe", excerpt: "Heiß" },
      tcard_2: { title: "Alt" },
    }

    expect(listChangedTranslations(snapshot, previous)).toEqual([
      "tpost_1.title",
      "tcard_1.title",
      "tcard_2.title",
    ])
  })

  it("compares a document by its content, whatever the order of its keys", () => {
    const snapshot = {
      timg_1: { body: { root: { type: "root", children: [] } } },
    }
    const previous = {
      timg_1: { body: { root: { children: [], type: "root" } } },
    }

    expect(listChangedTranslations(snapshot, previous)).toEqual([])
  })

  it("names nothing for equal states", () => {
    const state = { tpost_1: { title: "Suppe" } }

    expect(listChangedTranslations(state, { ...state })).toEqual([])
  })
})
