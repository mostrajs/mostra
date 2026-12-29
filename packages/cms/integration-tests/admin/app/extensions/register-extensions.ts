import { defineFieldComponent } from "@mostrajs/cms/admin-extensions"
import { TEST_FIELD_COMPONENT } from "../constants/extensions"

// Registered as a host does it, from a file the Admin runs at its start.
defineFieldComponent(TEST_FIELD_COMPONENT, {
  load: () =>
    import("./test-field-inputs.js").then((module) => ({
      default: module.TestFieldInputs,
    })),
})
