/**
 * @interface
 *
 * An object's identity and size, as reported after a write or a listing.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.0.0
 * @since 1.0.0
 */
export interface StoredObject {
  /**
   * The object key.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  key: string

  /**
   * Size in bytes.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  size: number
}
