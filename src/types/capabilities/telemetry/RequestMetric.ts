/**
 * @interface
 *
 * One request measurement.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.0.0
 * @since 1.0.0
 */
export interface RequestMetric {
  /**
   * Route or path — the key metrics are grouped by.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  route: string

  /**
   * HTTP method.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  method: string

  /**
   * Response status.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  status: number

  /**
   * How long the request took, in milliseconds.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  durationMs: number

  /**
   * Point of presence that served the request, where the runtime reports one.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  colo?: string

  /**
   * Country the request came from, where the runtime reports one.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  country?: string
}
