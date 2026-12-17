import CustomError from "~~/shared/helpers/error/customError.js";

let active = false;
const WAITERS: (() => void)[] = [];

/**
 * Acquire the process-owned boundary with bounded queue length and lifetime.
 *
 * @return Completion when this operation owns the boundary
 */
async function __acquire() {
  if (!active) {
    active = true;
    return;
  }
  if (WAITERS.length >= 128) {
    throw CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Storage is busy",
    });
  }
  await new Promise<void>((resolve, reject) => {
    const start = () => {
      clearTimeout(deadline);
      resolve();
    };
    const deadline = setTimeout(() => {
      const index = WAITERS.indexOf(start);
      if (index !== -1) {
        WAITERS.splice(index, 1);
      }
      reject(
        CustomError.create({
          code: CustomError.codes.RETRY,
          message: "Storage is busy",
        }),
      );
    }, 30_000);
    WAITERS.push(start);
  });
}

/**
 * Serialize capacity admission, policy updates and writes per process.
 *
 * @description
 * The supported deployment has one Node process. At most 128 waiters retain
 * request state for up to 30 seconds. Queue deadlines are cleared on admission;
 * failures release the next waiter in finally. No policy or scan is cached.
 *
 * @template T - Operation result
 * @param operation - Work owning the capacity boundary until it settles
 * @return Exclusive operation result
 */
export default async function <T>(operation: () => Promise<T>): Promise<T> {
  await __acquire();
  try {
    return await operation();
  } finally {
    const next = WAITERS.shift();
    if (next) {
      next();
    } else {
      active = false;
    }
  }
}
