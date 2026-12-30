import { XMarkMini } from "@medusajs/icons"
import { Badge, clx } from "@medusajs/ui"
import { AnimatePresence, motion } from "motion/react"
import {
  type FocusEvent,
  type KeyboardEvent,
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from "react"
import { useManagerFormFieldsTranslation } from "../../../i18n/hooks/use-manager-form-fields-translation"

type ChipInputProps = {
  value: string[]
  onChange: (value: string[]) => void
  onBlur?: () => void
  /** Set on the text input, so a label's `htmlFor` focuses it. */
  id?: string
  "aria-describedby"?: string
  "aria-invalid"?: boolean
  name?: string
  disabled?: boolean
  placeholder?: string
}

/** The movement of the chip that holds the text an editor tries to add again. */
const SHAKE = {
  x: [0, -2, 2, -2, 2, 0],
  transition: { duration: 0.3 },
}

/** How long that chip is marked, in milliseconds. */
const DUPLICATE_MARK_MS = 300

/**
 * A text input that holds a list of texts as chips, after the dashboard's own component. Enter, a comma or
 * leaving the input adds the typed text, and a text already in the list is marked instead. Backspace in an
 * empty input removes the last chip.
 *
 * @param props - The list and its handler, what ties the input to its label and its error, and its state.
 */
export const ChipInput = forwardRef<HTMLInputElement, ChipInputProps>(
  (
    {
      value,
      onChange,
      onBlur,
      id,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      disabled,
      name,
      placeholder,
    },
    ref
  ) => {
    const { t } = useManagerFormFieldsTranslation()
    const innerRef = useRef<HTMLInputElement>(null)
    const [duplicateIndex, setDuplicateIndex] = useState<number | null>(null)

    useImperativeHandle<HTMLInputElement | null, HTMLInputElement | null>(
      ref,
      () => innerRef.current
    )

    /**
     * Adds a typed text at the end of the list, or marks the chip that holds it already.
     *
     * @param text - The typed text.
     */
    const addChip = (text: string) => {
      const chip = text.trim()

      if (!chip) {
        return
      }

      if (value.includes(chip)) {
        setDuplicateIndex(value.indexOf(chip))
        setTimeout(() => setDuplicateIndex(null), DUPLICATE_MARK_MS)
        return
      }

      onChange([...value, chip])
    }

    /**
     * Removes one chip by its place, as a stored list may hold a text twice.
     *
     * @param index - The chip's place.
     */
    const handleRemove = (index: number) =>
      onChange(value.filter((_, position) => position !== index))

    /**
     * Adds what is typed when the editor leaves the input.
     *
     * @param event - The blur event.
     */
    const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
      onBlur?.()
      addChip(event.target.value)
      event.target.value = ""
    }

    /**
     * Adds the typed text on Enter and a comma, and removes the last chip on Backspace in an empty input.
     *
     * @param event - The key event.
     */
    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      const input = event.currentTarget

      if (event.key === "Enter" || event.key === ",") {
        event.preventDefault()
        addChip(input.value)
        input.value = ""
      }

      if (event.key === "Backspace" && !input.value && value.length) {
        handleRemove(value.length - 1)
      }
    }

    return (
      <div
        className={clx(
          "shadow-borders-base flex min-h-8 flex-wrap items-center gap-1 rounded-md px-2 py-1.5",
          "transition-fg focus-within:shadow-borders-interactive-with-active",
          "has-[input:disabled]:bg-ui-bg-disabled has-[input:disabled]:text-ui-fg-disabled has-[input:disabled]:cursor-not-allowed",
          "bg-ui-bg-field hover:bg-ui-bg-field-hover"
        )}
        tabIndex={-1}
        onClick={() => innerRef.current?.focus()}
      >
        {value.map((chip, index) => (
          <AnimatePresence key={`${chip}-${index}`}>
            <Badge
              size="2xsmall"
              className={clx(
                "transition-fg min-w-0 max-w-full gap-x-0.5 overflow-hidden pl-1.5 pr-1",
                { "shadow-borders-focus": index === duplicateIndex }
              )}
              asChild
            >
              <motion.div
                animate={index === duplicateIndex ? SHAKE : undefined}
              >
                <span className="min-w-0 truncate" title={chip}>
                  {chip}
                </span>
                <button
                  tabIndex={-1}
                  type="button"
                  disabled={disabled}
                  aria-label={t("chipInput.remove", { name: chip })}
                  onClick={() => handleRemove(index)}
                  className="text-ui-fg-subtle transition-fg shrink-0 outline-none"
                >
                  <XMarkMini />
                </button>
              </motion.div>
            </Badge>
          </AnimatePresence>
        ))}
        <input
          className={clx(
            "caret-ui-fg-base text-ui-fg-base txt-compact-small flex-1 appearance-none bg-transparent",
            "disabled:text-ui-fg-disabled disabled:cursor-not-allowed",
            "focus:outline-none",
            "placeholder:text-ui-fg-muted"
          )}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          id={id}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          disabled={disabled}
          name={name}
          ref={innerRef}
          placeholder={value.length === 0 ? placeholder : undefined}
          autoComplete="off"
        />
      </div>
    )
  }
)

ChipInput.displayName = "ChipInput"
