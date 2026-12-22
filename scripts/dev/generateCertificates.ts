import { execFileSync } from "node:child_process";
import { createPrivateKey, X509Certificate } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmdirSync,
  rmSync,
} from "node:fs";
import { networkInterfaces } from "node:os";
import { resolve } from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";

const PRIVATE_IPV4 = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;
const DIRECTORY = resolve(".certs");
const LOCK = resolve(DIRECTORY, "generate.lock");
const CERTIFICATE = "localhost.pem";
const KEY = "localhost-key.pem";
const RENEWAL_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const LOCK_TIMEOUT_MS = 30_000;
const RETRY_MS = 100;

/**
 * Include loopback and LAN addresses without requesting public IP identities.
 *
 * @return Unique IP addresses for the certificate's alternative names.
 */
const getAddresses = () => {
  const addresses = new Set([
    "127.0.0.1",
    "::1",
  ]);

  for (const entries of Object.values(networkInterfaces())) {
    for (const { address, family, internal } of entries ?? []) {
      if (!internal && family === "IPv4" && PRIVATE_IPV4.test(address)) {
        addresses.add(address);
      }
    }
  }

  return [
    ...addresses,
  ];
};

/**
 * Check the current mkcert authority before allowing issuance.
 *
 * @return Local root certificate used to verify cached and new certificates.
 */
const getAuthority = () => {
  let directory: string;

  try {
    directory = execFileSync(
      "mkcert",
      [
        "-CAROOT",
      ],
      {
        encoding: "utf8",
      },
    ).trim();
  } catch {
    throw new Error(
      "Cannot run mkcert. Install mkcert and run 'mkcert -install'.",
    );
  }

  try {
    return new X509Certificate(readFileSync(resolve(directory, "rootCA.pem")));
  } catch {
    throw new Error("Cannot read the local CA. Run 'mkcert -install'.");
  }
};

/**
 * Validate both files before reuse or publication.
 *
 * @param directory - Directory containing the certificate and private key.
 * @param authority - Current mkcert root.
 * @param addresses - Required loopback and LAN addresses.
 * @return Whether the pair is valid and covers all required names.
 */
const isUsable = (
  directory: string,
  authority: X509Certificate,
  addresses: string[],
) => {
  try {
    const certificate = new X509Certificate(
      readFileSync(resolve(directory, CERTIFICATE)),
    );
    const key = createPrivateKey(readFileSync(resolve(directory, KEY)));
    const now = Date.now();

    return (
      certificate.validFromDate.getTime() <= now &&
      certificate.validToDate.getTime() >= now + RENEWAL_WINDOW_MS &&
      certificate.checkPrivateKey(key) &&
      certificate.checkIssued(authority) &&
      certificate.verify(authority.publicKey) &&
      certificate.checkHost("localhost") !== undefined &&
      addresses.every((address) => certificate.checkIP(address))
    );
  } catch {
    return false;
  }
};

/**
 * Serialize independent dev and test launches, including first-time issuance.
 *
 * @param deadline - Latest retry time in milliseconds since the epoch.
 */
const acquireLock = async (deadline: number): Promise<void> => {
  try {
    mkdirSync(LOCK);
  } catch (error) {
    if (
      !(error instanceof Error && "code" in error && error.code === "EEXIST")
    ) {
      throw error;
    }

    if (Date.now() >= deadline) {
      throw new Error(
        `Certificate generation timed out. If no generator is running, remove ${LOCK}.`,
      );
    }

    await delay(RETRY_MS);
    return acquireLock(deadline);
  }
};

/**
 * Stage the pair privately so a failed mkcert invocation preserves existing files.
 */
const generate = async () => {
  const authority = getAuthority();
  mkdirSync(DIRECTORY, {
    mode: 0o700,
    recursive: true,
  });
  await acquireLock(Date.now() + LOCK_TIMEOUT_MS);

  try {
    const addresses = getAddresses();

    if (
      !process.argv.includes("--force") &&
      isUsable(DIRECTORY, authority, addresses)
    ) {
      console.info("Using existing local HTTPS certificate.");
      return;
    }

    const staging = mkdtempSync(resolve(DIRECTORY, "pending-"));

    try {
      execFileSync(
        "mkcert",
        [
          "-cert-file",
          resolve(staging, CERTIFICATE),
          "-key-file",
          resolve(staging, KEY),
          "localhost",
          ...addresses,
        ],
        {
          stdio: "inherit",
        },
      );

      if (!isUsable(staging, authority, addresses)) {
        throw new Error(
          "mkcert produced an invalid certificate or private key.",
        );
      }

      for (const file of [
        KEY,
        CERTIFICATE,
      ]) {
        renameSync(resolve(staging, file), resolve(DIRECTORY, file));
      }
    } finally {
      rmSync(staging, {
        recursive: true,
        force: true,
      });
    }
  } finally {
    rmdirSync(LOCK);
  }
};

try {
  await generate();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
