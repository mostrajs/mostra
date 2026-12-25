/** The type of a field in the config, which decides its input and the column it may sit on. */
export enum FieldType {
  TEXT = "text",
  TEXTAREA = "textarea",
  SLUG = "slug",
  MEDIA = "media",
  NUMBER = "number",
  BOOLEAN = "boolean",
  DATE = "date",
  SELECT = "select",
  COMBOBOX = "combobox",
  TEXT_LIST = "text_list",
  URL = "url",
  RICHTEXT = "richtext",
  RELATIONSHIP = "relationship",
}
