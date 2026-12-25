import { defineRichTextEditor } from "@mostrajs/cms/admin-extensions"
import { lexicalEditor } from "../../lib/lexical-editor"

jest.mock("@mostrajs/cms/admin-extensions", () => ({
  defineRichTextEditor: jest.fn(),
}))

describe("the file the Admin runs when it starts", () => {
  it("registers the editor under the name and with the format the config gets", () => {
    require("../cell-renderers")

    const { name, format } = lexicalEditor()

    expect(defineRichTextEditor).toHaveBeenCalledTimes(1)
    expect(defineRichTextEditor).toHaveBeenCalledWith(name, {
      format,
      load: expect.any(Function),
    })
  })
})
