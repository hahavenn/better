/**
 * Format elapsed recording time without wrapping at one hour.
 *
 * @param seconds - Accumulated captured time
 * @return Clock label for the recording controls
 */
export default function (seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const remainder = String(total % 60).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${remainder}`
    : `${minutes}:${remainder}`;
}
