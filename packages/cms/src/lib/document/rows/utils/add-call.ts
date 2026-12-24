/**
 * Adds a model's call to the calls of one kind when the model has none yet, or finds the one it has.
 *
 * @param calls - The calls of one kind.
 * @param key - The model's service key.
 * @param buildCall - Builds the model's empty call.
 * @returns The model's call.
 */
export const addCall = <Call extends { key: string }>(
  calls: Call[],
  key: string,
  buildCall: () => Call
): Call => {
  const existingCall = calls.find((call) => call.key === key)

  if (existingCall) {
    return existingCall
  }

  const call = buildCall()

  calls.push(call)

  return call
}
