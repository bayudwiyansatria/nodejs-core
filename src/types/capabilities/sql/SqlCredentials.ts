/**
 * @interface
 *
 * Everything needed to open a connection to an external SQL database.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.0.0
 * @since 1.0.0
 */
export interface SqlCredentials {
  /**
   * Hostname to connect to.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  host: string

  /**
   * Port paired with {@link SqlCredentials.host}.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  port: number

  /**
   * Database user.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  user: string

  /**
   * Password.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  password: string

  /**
   * Name of the database to connect to.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  database: string
}
