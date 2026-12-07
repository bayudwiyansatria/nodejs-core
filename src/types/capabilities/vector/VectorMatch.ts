/**
 * @interface
 *
 * One result of a similarity search.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.0.0
 * @since 1.0.0
 */
export interface VectorMatch {
  /**
   * Id of the matched vector.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  id: string

  /**
   * Similarity score.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  score: number

  /**
   * Metadata stored with the vector, when it was requested.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.0.0
   * @since 1.0.0
   */
  metadata?: Record<string, unknown>
}
