/**
 * How a collection's fields and areas are split into what a save checks together: `SECTION`, every
 * section a scope, or `DOCUMENT`, the whole document one scope.
 */
export enum ValidationScopeMode {
  SECTION = "section",
  DOCUMENT = "document",
}
