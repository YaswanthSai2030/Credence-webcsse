import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const port = 3000;
const projectFolder = fileURLToPath(new URL(".", import.meta.url));
const publicFolder = resolve(projectFolder, "public");
const dataFolder = resolve(projectFolder, "data");
const databaseFile = resolve(dataFolder, "credence.db");

await mkdir(dataFolder, { recursive: true });

const database = new DatabaseSync(databaseFile);
database.exec("PRAGMA foreign_keys = ON;");
database.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    date TEXT NOT NULL,
    description TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS registrations (
    id INTEGER PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id),
    participant_type TEXT NOT NULL
      CHECK (participant_type IN ('student', 'external')),
    name TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE,
    college TEXT NOT NULL,
    roll_number TEXT,
    department TEXT,
    organization TEXT,
    contact_details TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (event_id, email)
  );
`);

const savedEventCount = database.prepare("SELECT COUNT(*) AS count FROM events").get().count;

if (savedEventCount === 0) {
  const addStarterEvent = database.prepare(`
    INSERT INTO events (id, name, date, description)
    VALUES (?, ?, ?, ?)
  `);

  addStarterEvent.run(
    "techfest-2027",
    "TechFest",
    "2027-03-15",
    "A day of technology talks and competitions."
  );
  addStarterEvent.run(
    "design-workshop-2027",
    "Design Workshop",
    "2027-03-22",
    "A hands-on workshop for creative ideas."
  );
}

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8"
  });
  response.end(JSON.stringify(data));
}

async function readJson(request) {
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of request) {
    totalBytes += chunk.length;

    if (totalBytes > 20_000) {
      throw new Error("Request body is too large.");
    }

    chunks.push(chunk);
  }

  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function listEvents() {
  return database
    .prepare("SELECT id, name, date, description FROM events ORDER BY date, name")
    .all();
}

async function handleApiRequest(request, response, url) {
  if (request.method === "GET" && url.pathname === "/api/events") {
    return sendJson(response, 200, { events: listEvents() });
  }

  if (request.method === "POST" && url.pathname === "/api/events") {
    let form;

    try {
      form = await readJson(request);
    } catch {
      return sendJson(response, 400, {
        error: "The event details could not be read. Please try again."
      });
    }

    const name = cleanText(form.name);
    const date = cleanText(form.date);
    const description = cleanText(form.description);

    if (!name || !date || !description) {
      return sendJson(response, 400, {
        error: "Enter an event name, date, and description."
      });
    }

    const id = randomUUID();
    database
      .prepare("INSERT INTO events (id, name, date, description) VALUES (?, ?, ?, ?)")
      .run(id, name, date, description);

    const event = database
      .prepare("SELECT id, name, date, description FROM events WHERE id = ?")
      .get(id);

    return sendJson(response, 201, {
      message: "Event saved.",
      event
    });
  }

  const registrationRoute = url.pathname.match(
    /^\/api\/events\/([^/]+)\/registrations$/
  );

  if (request.method === "POST" && registrationRoute) {
    let form;

    try {
      form = await readJson(request);
    } catch {
      return sendJson(response, 400, {
        error: "The registration form could not be read. Please try again."
      });
    }

    const eventId = decodeURIComponent(registrationRoute[1]);
    const event = database
      .prepare("SELECT id, name FROM events WHERE id = ?")
      .get(eventId);

    if (!event) {
      return sendJson(response, 404, { error: "That event was not found." });
    }

    const participantType = cleanText(form.participantType);
    const name = cleanText(form.name);
    const email = cleanText(form.email).toLowerCase();
    const college = cleanText(form.college);
    const rollNumber = cleanText(form.rollNumber);
    const department = cleanText(form.department);
    const organization = cleanText(form.organization);
    const contactDetails = cleanText(form.contactDetails);

    if (!name || !email || !college) {
      return sendJson(response, 400, {
        error: "Enter your name, email, and college."
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(response, 400, {
        error: "Enter a valid email address."
      });
    }

    if (participantType === "student" && (!rollNumber || !department)) {
      return sendJson(response, 400, {
        error: "Students must enter a roll number and department."
      });
    }

    if (
      participantType === "external" &&
      (!organization || !contactDetails)
    ) {
      return sendJson(response, 400, {
        error: "External participants must enter an organization and contact details."
      });
    }

    if (!["student", "external"].includes(participantType)) {
      return sendJson(response, 400, {
        error: "Choose Student or External participant."
      });
    }

    const result = database
      .prepare(`
        INSERT OR IGNORE INTO registrations (
          event_id,
          participant_type,
          name,
          email,
          college,
          roll_number,
          department,
          organization,
          contact_details
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        eventId,
        participantType,
        name,
        email,
        college,
        participantType === "student" ? rollNumber : null,
        participantType === "student" ? department : null,
        participantType === "external" ? organization : null,
        participantType === "external" ? contactDetails : null
      );

    if (result.changes === 0) {
      return sendJson(response, 409, {
        error: "This email is already registered for this event."
      });
    }

    return sendJson(response, 201, {
      message: `Registration saved for ${event.name}.`,
      registrationId: Number(result.lastInsertRowid)
    });
  }

  return sendJson(response, 404, { error: "API route not found." });
}

const contentTypes = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript"
};

async function servePageFile(request, response, pathname) {
  if (request.method !== "GET") {
    response.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    return response.end("Method not allowed");
  }

  let requestedPath;

  try {
    requestedPath = decodeURIComponent(
      pathname === "/" ? "index.html" : pathname.slice(1)
    );
  } catch {
    response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    return response.end("Invalid URL");
  }

  const filePath = resolve(publicFolder, requestedPath);
  const publicRoot = `${publicFolder}${sep}`;

  if (filePath !== resolve(publicFolder, "index.html") && !filePath.startsWith(publicRoot)) {
    response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    return response.end("Forbidden");
  }

  try {
    const contents = await readFile(filePath);
    const contentType = contentTypes[extname(filePath)] || "application/octet-stream";

    response.writeHead(200, {
      "Content-Type": `${contentType}; charset=utf-8`
    });
    response.end(contents);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (url.pathname.startsWith("/api/")) {
    return handleApiRequest(request, response, url);
  }

  return servePageFile(request, response, url.pathname);
});

server.listen(port, () => {
  console.log(`Credence is running at http://localhost:${port}`);
});

