import type { ConfigText, Translate } from "./admin-shared/types/text"
/**
 * Names a translation as a text of the config, so a label reads as the value it stands for:
 * `label: translationKey("page.singular")`. It is `({ t }) => t(key, options)`, which the plugin runs
 * when the CMS is first used. The name breaks the verb rule on purpose: it stands where a config takes a
 * value.
 *
 * @param key - The key, in `options.ns` or the config's `admin.translationNs`.
 * @param options - i18next's options, with the namespace.
 * @returns The text.
 */
export const translationKey =
  (key: string, options?: Parameters<Translate>[1]): ConfigText =>
  ({ t }) =>
    t(key, options)
