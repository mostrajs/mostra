import { pickDraftChanges } from "../pick-draft-changes"

describe("pickDraftChanges", () => {
  const allowed = { tpost_1: ["title", "excerpt"], tcard_1: ["title"] }

  it("picks the fields the draft changed from its snapshot, by row", () => {
    const snapshot = {
      tpost_1: { title: "Eintopf", excerpt: "Unverändert" },
      tcard_1: { title: "Karte" },
    }

    expect(
      pickDraftChanges(snapshot, ["tpost_1.title", "tcard_1.title"], allowed)
    ).toEqual({ tpost_1: { title: "Eintopf" }, tcard_1: { title: "Karte" } })
  })

  it("writes a changed field the snapshot no longer holds as empty, so its live translation is cleared", () => {
    expect(pickDraftChanges({}, ["tpost_1.excerpt"], allowed)).toEqual({
      tpost_1: { excerpt: null },
    })
  })

  it("leaves out a row that is no longer the document's and a field that can no longer be translated", () => {
    const snapshot = {
      tgone_1: { title: "Weg" },
      tpost_1: { notes: "Köcheln" },
    }

    expect(
      pickDraftChanges(snapshot, ["tgone_1.title", "tpost_1.notes"], allowed)
    ).toEqual({})
  })
})
