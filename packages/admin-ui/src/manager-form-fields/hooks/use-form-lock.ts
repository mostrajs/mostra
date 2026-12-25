import { useContext } from "react"
import { getOrCreateContext } from "../../store/get-or-create-context"

/** Whether the form around the fields is locked, such as while it is saved. */
export const FormLockContext = getOrCreateContext("formLock", false)

/**
 * Tells a field or a list of blocks whether the form around it is locked, so it takes no change.
 *
 * @returns Whether the form is locked, `false` outside a `FormLockContext`.
 */
export const useFormLock = (): boolean => useContext(FormLockContext)
