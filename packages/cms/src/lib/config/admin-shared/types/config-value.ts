/**
 * A config value, or a function of the params the plugin gives it. The function runs once on the server, when
 * the CMS is first used. The registry keeps what it returns, which may differ from the value's type. A key
 * whose value is itself a function, such as `serverTransform`, cannot take this form. The plugin would call
 * that function when it reads the config.
 */
export type ConfigValue<TValue, TParams, TResult = TValue> =
  TValue | ((params: TParams) => TResult)

/**
 * A value the plugin has a default for: a value, which replaces the defaults, or a function given them
 * under the name the key states, as `({ defaultFeatures }) => defaultFeatures.filter(...)`, which gets a
 * copy and cannot change them.
 */
export type DefaultsValue<TValue, TName extends string> = ConfigValue<
  TValue,
  Record<TName, TValue>
>
