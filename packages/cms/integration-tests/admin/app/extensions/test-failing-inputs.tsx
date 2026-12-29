/**
 * A host's component for the browser tests that throws each time it renders.
 */
export const TestFailingInputs = (): never => {
  throw new Error("This component always fails")
}
