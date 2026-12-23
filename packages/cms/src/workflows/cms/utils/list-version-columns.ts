import { VERSION_COLUMNS } from "../constants/version-columns"

/**
 * Lists the columns a read of versions selects.
 *
 * @param withSnapshot - Whether the read takes the snapshots too.
 * @returns The columns, `snapshot` among them when asked for.
 */
export const listVersionColumns = (withSnapshot?: boolean): string[] =>
  withSnapshot ? [...VERSION_COLUMNS, "snapshot"] : VERSION_COLUMNS
