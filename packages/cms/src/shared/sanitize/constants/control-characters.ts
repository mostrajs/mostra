/** The message of a text refused for a control character. */
export const CONTROL_CHARACTERS_MESSAGE =
  "Remove the control characters from this text"

export const CONTROL_CHARACTERS_PATTERN = /[\u0000-\u001f\u007f]/

export const CONTROL_CHARACTERS_BUT_LINE_BREAKS_PATTERN =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/
