# api-create

Zero-dependency `node:http` server that auto-mounts `end-points.js` routes to create folders and files safely inside `process.cwd()` (or `--dir <path>`).

## Usage (`npx`)

Run from any empty folder:

```bash
npx api-create
```

Options:

```bash
npx api-create --port 4000
npx api-create --dir ./target-folder
npx api-create --help
```

## Endpoints

Routes are auto-discovered recursively from `api/**/end-points.js` inside the package, while all file/folder operations target `rootDir` (`process.cwd()` by default):

- `POST /api/folder` — `{ "path": "src/routes" }`
  - `201` `{ "ok": true, "path": "src/routes", "created": true }`
  - `200` `{ "ok": true, "path": "src/routes", "created": false }` (already exists)
  - `409` if the path already exists as a file
  - `400` if `path` is missing or escapes `rootDir`
- `POST /api/file` — `{ "path": "src/routes/hello.js", "content": "export default 1;\n" }`
  - Non-destructive (`flag: "wx"`): never overwrites existing files
  - `201` `{ "ok": true, "path": "src/routes/hello.js", "created": true }`
  - `200` `{ "ok": true, "path": "src/routes/hello.js", "created": false }` (already exists)
  - `409` if the path already exists as a directory
  - `400` if `path` is missing/escapes `rootDir` or `content` is not a string

## Local Development

```bash
npm start
```

## Structure

- `bin/cli.js` — `npx` CLI entry point (`--port`, `--dir`, `--help`)
- `app.js` — `node:http` server loading `api/` from the package directory and targeting `process.cwd()`
- `lib/fileRouter.js` — Windows-safe recursive `end-points.js` loader (`pathToFileURL`)
- `api/folder/end-points.js` — `POST /api/folder`
- `api/file/end-points.js` — `POST /api/file`
- `api/resolveSafePath.js` — path-traversal guard (automatically skipped by `end-points.js` loader)

## License

MIT © KeshavSoft
