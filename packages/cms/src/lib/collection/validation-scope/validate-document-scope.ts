import type { RegistryArea } from "../../area"
import { buildConfigError } from "../../config"
import type { RegistryField } from "../../field"
import { FieldRequired } from "../../../shared/field/constants/field-required"

/**
 * Checks that a singleton checked whole at every save has what a save needs in one place. With a required
 * field in each of two forms, neither form could save before the other.
 *
 * @param fields - The singleton's fields, those a publish needs required always.
 * @param areas - Its areas.
 * @param places - The places it is edited in, from `listEditPlaces`.
 * @param path - Where the config sits, for error messages.
 * @throws When its required fields and its areas with `minRows` are in more than one place.
 */
export const validateDocumentScope = (
  fields: RegistryField[],
  areas: RegistryArea[],
  places: string[][],
  path: string
): void => {
  const requiredNames = [
    ...fields.filter(({ required }) => required === FieldRequired.ALWAYS),
    ...areas.filter(({ minRows }) => minRows),
  ].map(({ name }) => name)
  const neededPlaces = places.filter((names) =>
    names.some((name) => requiredNames.includes(name))
  )

  if (neededPlaces.length > 1) {
    throw buildConfigError(
      `${path}: "validationScope" "document" needs the required fields in one place, as their forms would block each other`
    )
  }
}
