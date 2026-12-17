import __exclusive from "./__coordinateCapacity.js";
import __snapshot from "./__snapshot.js";

/**
 * Expose process-local admission coordination and filesystem measurement.
 *
 * @description
 * Callers hold the exclusive boundary while using a snapshot for admission.
 * No snapshot or policy value is cached between operations.
 */
const FileCapacity = {
  exclusive: __exclusive,
  snapshot: __snapshot,
};
export default FileCapacity;
