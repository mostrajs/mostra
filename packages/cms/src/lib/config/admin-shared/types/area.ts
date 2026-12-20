import type { ConfigText } from "./text"
export type AreaConfig<TText = ConfigText> = {
  label: TText
  blocks: string[]
  minRows?: number
  maxRows?: number
}
