/**
 * Lists the names of the `list` and `listAndCount` methods a class of `MedusaService` generates on its
 * prototype, one pair per model, such as `listTestRecipes` and `listAndCountTestRecipes`. No other
 * generated method starts with `list`.
 *
 * @param prototype - The prototype of the class `MedusaService` returned.
 * @returns The names.
 */
export const listReadMethodNames = (prototype: object): string[] =>
  Object.getOwnPropertyNames(prototype).filter((name) =>
    name.startsWith("list")
  )
