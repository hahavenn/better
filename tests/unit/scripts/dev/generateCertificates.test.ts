import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  checkIP: vi.fn(),
  checkIssued: vi.fn(),
  checkPrivateKey: vi.fn(),
  delay: vi.fn(),
  mkdir: vi.fn(),
  process: {
    argv: [] as string[],
    exitCode: 0,
  },
  read: vi.fn(),
  remove: vi.fn(),
  rename: vi.fn(),
  run: vi.fn(),
  stage: vi.fn(),
  unlock: vi.fn(),
  validTo: new Date(),
}));

vi.mock("node:process", () => ({
  default: mocks.process,
}));
vi.mock("node:child_process", () => ({
  execFileSync: mocks.run,
}));
vi.mock("node:timers/promises", () => ({
  setTimeout: mocks.delay,
}));
vi.mock("node:fs", () => ({
  mkdirSync: mocks.mkdir,
  mkdtempSync: mocks.stage,
  readFileSync: mocks.read,
  renameSync: mocks.rename,
  rmdirSync: mocks.unlock,
  rmSync: mocks.remove,
}));
vi.mock("node:os", () => ({
  networkInterfaces: () => ({
    lan: [
      "10.0.0.1",
      "172.16.0.2",
      "192.168.1.2",
      "172.32.0.1",
      "203.0.113.1",
      "10.0.0.1",
    ].map((address) => ({
      address,
      family: "IPv4",
      internal: false,
    })),
    loopback: [
      {
        address: "10.0.0.2",
        family: "IPv4",
        internal: true,
      },
    ],
  }),
}));
vi.mock("node:crypto", () => ({
  createPrivateKey: vi.fn(),
  X509Certificate: class {
    validFromDate = new Date(0);
    validToDate = mocks.validTo;
    checkIP = mocks.checkIP;
    checkHost = () => "localhost";
    checkIssued = mocks.checkIssued;
    checkPrivateKey = mocks.checkPrivateKey;
    verify = () => true;
  },
}));

const generate = () => import("~~/scripts/dev/generateCertificates.js");
const DAY_MS = 86_400_000;

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  mocks.process.argv = [];
  mocks.process.exitCode = 0;
  mocks.run.mockReturnValue("/authority");
  mocks.stage.mockReturnValue("/pending");
  mocks.validTo = new Date(Date.now() + 60 * DAY_MS);
  mocks.checkIP.mockReturnValue(true);
  mocks.checkIssued.mockReturnValue(true);
  mocks.checkPrivateKey.mockReturnValue(true);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("development HTTPS certificates", () => {
  it("reuses a valid certificate and releases the lock", async () => {
    await generate();
    expect(mocks.run).toHaveBeenCalledTimes(1);
    expect(mocks.stage).not.toHaveBeenCalled();
    expect(mocks.unlock).toHaveBeenCalledOnce();
    expect(mocks.process.exitCode).toBe(0);
  });

  it("forces issuance for loopback and unique private LAN addresses only", async () => {
    mocks.process.argv.push("--force");
    await generate();
    expect(mocks.run).toHaveBeenLastCalledWith(
      "mkcert",
      [
        "-cert-file",
        "/pending/localhost.pem",
        "-key-file",
        "/pending/localhost-key.pem",
        "localhost",
        "127.0.0.1",
        "::1",
        "10.0.0.1",
        "172.16.0.2",
        "192.168.1.2",
      ],
      expect.any(Object),
    );
    expect(mocks.rename).toHaveBeenCalledTimes(2);
  });

  it.each([
    "certificate",
    "key",
    "different key",
    "new IP",
    "changed CA",
    "expired",
    "expiring",
  ])("replaces an unusable pair (%s)", async (reason) => {
    if (reason === "certificate" || reason === "key") {
      mocks.read.mockReturnValueOnce("root");
      if (reason === "key") {
        mocks.read.mockReturnValueOnce("certificate");
      }
      mocks.read.mockImplementationOnce(() => {
        throw new Error("Missing or damaged");
      });
    } else if (reason === "different key") {
      mocks.checkPrivateKey.mockReturnValueOnce(false);
    } else if (reason === "new IP") {
      mocks.checkIP.mockReturnValueOnce(undefined);
    } else if (reason === "changed CA") {
      mocks.checkIssued.mockReturnValueOnce(false);
    } else {
      mocks.validTo = new Date(
        Date.now() + (reason === "expired" ? -1 : 29) * DAY_MS,
      );
      mocks.stage.mockImplementationOnce(() => {
        mocks.validTo = new Date(Date.now() + 60 * DAY_MS);
        return "/pending";
      });
    }

    await generate();
    expect(mocks.rename).toHaveBeenCalledTimes(2);
    expect(mocks.remove).toHaveBeenCalledOnce();
    expect(mocks.unlock).toHaveBeenCalledOnce();
  });

  it("stops before changing files if mkcert is unavailable", async () => {
    mocks.run.mockImplementationOnce(() => {
      throw new Error("ENOENT");
    });
    await generate();
    expect(mocks.process.exitCode).toBe(1);
    expect(mocks.mkdir).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("Install mkcert"),
    );
  });

  it("waits for another generator and rechecks its result", async () => {
    mocks.mkdir.mockReturnValueOnce(undefined).mockImplementationOnce(() => {
      throw Object.assign(new Error("Busy"), {
        code: "EEXIST",
      });
    });
    await generate();
    expect(mocks.delay).toHaveBeenCalledOnce();
    expect(mocks.mkdir).toHaveBeenCalledTimes(3);
    expect(mocks.stage).not.toHaveBeenCalled();
    expect(mocks.unlock).toHaveBeenCalledOnce();
  });

  it("discards invalid staged output without replacing either original", async () => {
    mocks.checkPrivateKey.mockReturnValue(false);
    await generate();
    expect(mocks.process.exitCode).toBe(1);
    expect(mocks.rename).not.toHaveBeenCalled();
    expect(mocks.remove).toHaveBeenCalledOnce();
    expect(mocks.unlock).toHaveBeenCalledOnce();
  });
});
