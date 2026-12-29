// Input-field attributes helper.
//
// In the Muse space this was a build-time macro that copied each
// action's validation limits (maxLength, min/max, ...) onto the
// form inputs. On Cloudflare there is no such macro, so this
// returns empty attributes: the inputs keep the type/inputMode/
// aria-label written in the components, and the server still
// validates every value with the same schemas before saving.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function actionFields<T>(): any {
  const leaf: unknown = new Proxy({}, { get: () => ({}) });
  return new Proxy({}, { get: () => leaf });
}
