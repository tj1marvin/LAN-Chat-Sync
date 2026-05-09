import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import multer from "multer";
import sqlite3 from "sqlite3";
import { fileURLToPath } from "url";
import fs from "fs";
import type { Message, User, ServerToClientEvents, ClientToServerEvents } from "./src/types";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Database setup
const db = new sqlite3.Database("lan_chat.db");

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      userId TEXT,
      username TEXT,
      content TEXT,
      timestamp INTEGER,
      type TEXT,
      fileName TEXT,
      fileSize INTEGER,
      filePath TEXT,
      fileMime TEXT
    )
  `);
});

const app = express();
const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: "*" },
  maxHttpBufferSize: 1e8, // 100MB max file size for transfers via socket if needed, but we use multer
});

const PORT = 3000;

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Active users tracking
const activeUsers = new Map<string, User>();

// API Routes
app.post("/api/upload", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).send("No file uploaded");
  const userId = req.body.userId;
  const username = req.body.username;

  const message: Message = {
    id: Math.random().toString(36).substring(7),
    userId,
    username,
    content: `Shared a file: ${req.file.originalname}`,
    timestamp: Date.now(),
    type: 'file',
    fileInfo: {
      name: req.file.originalname,
      size: req.file.size,
      path: req.file.filename,
      mimeType: req.file.mimetype
    }
  };

  // Save to DB
  db.run(`
    INSERT INTO messages (id, userId, username, content, timestamp, type, fileName, fileSize, filePath, fileMime)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    message.id, message.userId, message.username, message.content, message.timestamp, 
    message.type, message.fileInfo?.name, message.fileInfo?.size, message.fileInfo?.path, message.fileInfo?.mimeType
  ]);

  io.emit("message:received", message);
  res.json(message);
});

app.get("/api/files/:filename", (req, res) => {
  const filePath = path.join(uploadsDir, req.params.filename);
  if (fs.existsSync(filePath)) {
    res.download(filePath);
  } else {
    res.status(404).send("File not found");
  }
});

// Socket.io Logic
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("user:join", (username) => {
    const user: User = {
      id: socket.id,
      username,
      color: `hsl(${Math.random() * 360}, 70%, 50%)`,
      lastActive: Date.now()
    };
    activeUsers.set(socket.id, user);
    
    // Send history
    db.all("SELECT * FROM messages ORDER BY timestamp ASC LIMIT 100", (err, rows: any[]) => {
      if (!err) {
        const history: Message[] = rows.map(row => ({
          id: row.id,
          userId: row.userId,
          username: row.username,
          content: row.content,
          timestamp: row.timestamp,
          type: row.type,
          fileInfo: row.type === 'file' ? {
            name: row.fileName,
            size: row.fileSize,
            path: row.filePath,
            mimeType: row.fileMime
          } : undefined
        }));
        socket.emit("history:loaded", history);
      }
    });

    io.emit("users:update", Array.from(activeUsers.values()));
  });

  socket.on("message:send", (content) => {
    const user = activeUsers.get(socket.id);
    if (!user) return;

    const message: Message = {
      id: Math.random().toString(36).substring(7),
      userId: user.id,
      username: user.username,
      content,
      timestamp: Date.now(),
      type: 'text'
    };

    db.run("INSERT INTO messages (id, userId, username, content, timestamp, type) VALUES (?, ?, ?, ?, ?, ?)",
      [message.id, message.userId, message.username, message.content, message.timestamp, message.type]
    );

    io.emit("message:received", message);
  });

  socket.on("disconnect", () => {
    activeUsers.delete(socket.id);
    io.emit("users:update", Array.from(activeUsers.values()));
    console.log("User disconnected:", socket.id);
  });
});

// Vite Middleware for Dev
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
