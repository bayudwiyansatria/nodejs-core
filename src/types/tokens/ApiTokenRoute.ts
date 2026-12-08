/**
 * @interface
 *
 * One group of routes that accepts an API token, and the scope the token must hold.
 *
 * @remarks
 * `pattern` matches as `SecuritySettings.excludedRoutes` does: an exact path, or a prefix ending in `/*`. `methods`
 * defaults to `GET` and `HEAD`, so a read scope never opens a write by accident; name the write methods to open them.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.0
 * @since 1.5.0
 */
export interface ApiTokenRoute {
  /**
   * The path, or a prefix ending in `/*`, such as `/api/v1/stocks/*`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  pattern: string

  /**
   * The HTTP methods a token may use on it. Defaults to `GET` and `HEAD`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  methods?: string[]

  /**
   * The scope the token must carry, such as `market:read`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  scope: string
}
