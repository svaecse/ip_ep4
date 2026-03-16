# Node.js Static HTTP Server

A zero-dependency static file server built using **only Node.js built-in modules** (`http`, `fs`, `path`).

## Project Structure

```
static-server/
├── server.js          ← Main server file
└── public/            ← Static files served to clients
    ├── index.html
    ├── styles.css
    └── data.json
```

## Run

```bash
node server.js
# Server starts at http://localhost:3000
```

## API Endpoints

| Method | Path          | Description                     |
|--------|---------------|---------------------------------|
| GET    | /api/status   | Server uptime, memory, version  |
| GET    | /api/files    | List all files in /public       |
| POST   | /api/echo     | Echo back any JSON body         |

## Features

- ✅ Serves all static files from `./public/`
- ✅ Correct MIME types for HTML, CSS, JS, JSON, images, fonts
- ✅ Path traversal attack prevention
- ✅ Streaming file delivery via `fs.createReadStream`
- ✅ 404 page for missing files
- ✅ CORS headers
- ✅ REST API routes alongside static serving
- ✅ Zero npm dependencies

## Example Requests

```bash
# Get server status
curl http://localhost:3000/api/status

# List served files
curl http://localhost:3000/api/files

# Echo JSON
curl -X POST http://localhost:3000/api/echo \
  -H "Content-Type: application/json" \
  -d '{"hello": "world"}'
```
