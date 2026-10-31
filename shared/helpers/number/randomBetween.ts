/**
 * Return a random number within a range
 *
 * @param min - Inclusive lower bound
 * @param max - Exclusive upper bound
 * @return Random number greater than or equal to `min` and less than `max`
 */
export default function (min: number, max: number) {
  return min + Math.random() * (max - min);
}
