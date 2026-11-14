/**
 * Model browser file handles entirely in memory for recovery unit tests.
 *
 * @description
 * Writable streams commit on close and preserve the preceding commit on abort.
 * A hook injects quota failures or suspends copying without filesystem I/O.
 *
 * @return Browser API doubles and inspection of committed fixture bytes
 */
export default function () {
  const files = new Map<string, Uint8Array>();
  const directories = new Set([
    "",
  ]);
  const journal = new Map<string, string>();
  const hooks: {
    beforeWrite: ((path: string) => Promise<void>) | undefined;
  } = {
    beforeWrite: undefined,
  };
  const encoder = new TextEncoder();

  function writable(path: string) {
    const chunks: Uint8Array[] = [];
    const sink = {
      async write(value: string | Blob | Uint8Array) {
        await hooks.beforeWrite?.(path);
        chunks.push(
          typeof value === "string"
            ? encoder.encode(value)
            : value instanceof Blob
              ? new Uint8Array(await value.arrayBuffer())
              : value.slice(),
        );
      },
      close() {
        const bytes = new Uint8Array(
          chunks.reduce((sum, chunk) => sum + chunk.length, 0),
        );
        let offset = 0;
        for (const chunk of chunks) {
          bytes.set(chunk, offset);
          offset += chunk.length;
        }
        files.set(path, bytes);
        return Promise.resolve();
      },
      abort() {
        chunks.length = 0;
        return Promise.resolve();
      },
    };
    return Object.assign(new WritableStream(sink), sink);
  }

  function directory(path: string): FileSystemDirectoryHandle {
    return {
      kind: "directory",
      name: path.split("/").at(-1) ?? "",
      getDirectoryHandle(
        name: string,
        options?: {
          create?: boolean;
        },
      ) {
        const child = path ? `${path}/${name}` : name;
        if (!(directories.has(child) || options?.create)) {
          return Promise.reject(
            new DOMException("Missing directory", "NotFoundError"),
          );
        }
        directories.add(child);
        return Promise.resolve(directory(child));
      },
      getFileHandle(
        name: string,
        options?: {
          create?: boolean;
        },
      ) {
        const child = `${path}/${name}`;
        if (!(files.has(child) || options?.create)) {
          return Promise.reject(
            new DOMException("Missing file", "NotFoundError"),
          );
        }
        if (!files.has(child)) {
          files.set(child, new Uint8Array());
        }
        return Promise.resolve({
          kind: "file",
          name,
          getFile: () =>
            Promise.resolve(
              new File(
                [
                  new Uint8Array(files.get(child) ?? []),
                ],
                name,
              ),
            ),
          createWritable: () => Promise.resolve(writable(child)),
        } as unknown as FileSystemFileHandle);
      },
      removeEntry(name: string) {
        const child = path ? `${path}/${name}` : name;
        for (const key of files.keys()) {
          if (key === child || key.startsWith(`${child}/`)) {
            files.delete(key);
          }
        }
        for (const key of directories) {
          if (key === child || key.startsWith(`${child}/`)) {
            directories.delete(key);
          }
        }
        return Promise.resolve();
      },
      *entries() {
        const prefix = path ? `${path}/` : "";
        for (const key of directories) {
          if (
            key.startsWith(prefix) &&
            key !== path &&
            !key.slice(prefix.length).includes("/")
          ) {
            yield [
              key.slice(prefix.length),
              directory(key),
            ];
          }
        }
      },
    } as unknown as FileSystemDirectoryHandle;
  }

  return {
    files,
    hooks,
    root: directory(""),
    localStorage: {
      getItem: (key: string) => journal.get(key) ?? null,
      setItem: (key: string, value: string) => journal.set(key, value),
      removeItem: (key: string) => journal.delete(key),
    },
    read: (path: string) => new TextDecoder().decode(files.get(path)),
    corrupt: (path: string, value: string) =>
      files.set(path, encoder.encode(value)),
  };
}
