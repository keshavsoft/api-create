# api-create

Zero-dependency `node:http` server with a minimal launchpad UI that auto-mounts `end-points.js` routes to create folders and files safely inside `process.cwd()` (or `--dir <path>`).

## Usage (`npx`)

Run from any empty folder:

```bash
npx --yes api-create@latest
```

Open **http://localhost:3005** to use the **Folder** and **File** creation UI.

Options:

```bash
npx --yes api-create@latest --port 4000
npx --yes api-create@latest --dir ./target-folder
npx --yes api-create@latest --help
```

## Endpoints

Routes are auto-discovered recursively from `api/**/end-points.js` inside the package, while all file/folder operations target `rootDir` (`process.cwd()` by default):

- `POST /api/folder/create` — `{ "path": "routes/users" }`
  - `201` `{ "ok": true, "path": "routes/users", "created": true }`
  - `200` `{ "ok": true, "path": "routes/users", "created": false }` (already exists)
  - `409` if the path already exists as a file
  - `400` if `path` is missing or escapes `rootDir`
- `POST /api/file/create` — `{ "path": "routes/users/end-points.js", "content": "" }`
  - Non-destructive (`flag: "wx"`): never overwrites existing files
  - `201` `{ "ok": true, "path": "routes/users/end-points.js", "created": true }`
  - `200` `{ "ok": true, "path": "routes/users/end-points.js", "created": false }` (already exists)
  - `409` if the path already exists as a directory
  - `400` if `path` is missing/escapes `rootDir` or `content` is not a string

## Local Development

```bash
npm start
```

## Structure

- `bin/cli.js` — `npx` CLI entry point (`--port`, `--dir`, `--help`)
- `app.js` — `node:http` server serving `api/` and `public/` from the package directory while targeting `process.cwd()`
- `lib/fileRouter.js` — Windows-safe recursive `end-points.js` loader (`pathToFileURL`)
- `public/` — minimal vanilla launchpad UI (`index.html`, `styles.css`, `app.js`)
- `api/folder/create/end-points.js` — `POST /api/folder/create`
- `api/file/create/end-points.js` — `POST /api/file/create`
- `api/resolveSafePath.js` — path-traversal guard (automatically skipped by `end-points.js` loader)

## License

MIT © KeshavSoft
