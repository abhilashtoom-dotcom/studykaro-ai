const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const path = require("path");
const bcrypt = require("bcrypt");
const fs = require("fs");
const multer = require("multer");
require("dotenv").config();
const { spawn } = require("child_process");

const pythonPath = path.join(
  __dirname,
  "..",
  "StudyKaro-Whisper",
  "venv",
  "Scripts",
  "python.exe"
);

const whisperScript = path.join(
  __dirname,
  "..",
  "StudyKaro-Whisper",
  "transcribe.py"
);

const app = express();
const PORT = process.env.PORT || 5000;

// ============================================
// MIDDLEWARE
// ============================================

app.use(cors());
app.use(express.json());

app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// ============================================
// MYSQL CONNECTION
// ============================================

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

db.connect((err) => {
  if (err) {
    console.error("MySQL connection failed:", err.message);
    return;
  }

  console.log("MySQL connected successfully");
  initializeAiTables();
});

// ============================================
// AUDIO UPLOAD
// ============================================

const audioStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = "uploads/audio";

    fs.mkdirSync(uploadPath, { recursive: true });

    cb(null, uploadPath);
  },

  filename: (req, file, cb) => {
    const filename = `audio-${Date.now()}.webm`;

    cb(null, filename);
  },
});

const uploadAudio = multer({
  storage: audioStorage,
});

// ============================================
// AI IMAGE UPLOAD
// ============================================

const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, "uploads", "ai-images");

    fs.mkdirSync(uploadPath, { recursive: true });

    cb(null, uploadPath);
  },

  filename: (req, file, cb) => {
    const extension =
      path.extname(file.originalname || "").toLowerCase() || ".jpg";

    cb(
      null,
      `ai-image-${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`
    );
  },
});

const uploadAiImage = multer({
  storage: imageStorage,
  limits: {
    fileSize: 8 * 1024 * 1024,
  },

  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(
        new Error("Only JPG, PNG, WEBP, and GIF images are supported.")
      );
    }

    cb(null, true);
  },
});

// ============================================
// AUDIO UPLOAD ROUTE
// ============================================

app.post(
  "/ai/upload-audio",
  uploadAudio.single("audio"),
  (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "No audio file received",
        });
      }

      console.log("Audio uploaded:", req.file.filename);
      console.log("Audio size:", req.file.size);

      res.json({
        success: true,
        message: "Audio uploaded successfully",
        filename: req.file.filename,
      });

    } catch (error) {
      console.error("Audio upload error:", error);

      res.status(500).json({
        success: false,
        message: "Audio upload failed",
      });
    }
  }
);

// ============================================
// AUDIO TRANSCRIPTION ROUTE
// ============================================

app.post("/ai/transcribe", (req, res) => {
  const { filename } = req.body;

  if (!filename || path.basename(filename) !== filename) {
    return res.status(400).json({
      success: false,
      message: "Invalid audio filename",
    });
  }

  const audioPath = path.join(
    __dirname,
    "uploads",
    "audio",
    filename
  );

  const python = spawn(pythonPath, [
    whisperScript,
    audioPath,
  ]);

  let transcript = "";
  let errorOutput = "";

  python.stdout.on("data", (data) => {
    transcript += data.toString();
  });

  python.stderr.on("data", (data) => {
    errorOutput += data.toString();
  });

  python.on("close", (code) => {
    if (code !== 0) {
      console.error("Whisper error:", errorOutput);

      return res.status(500).json({
        success: false,
        message: "Transcription failed",
      });
    }

    res.json({
      success: true,
      transcript: transcript.trim(),
    });
  });
});

// ============================================
// HOME ROUTE
// ============================================

app.get("/", (req, res) => {
  res.json({
    message: "StudyKaro API is running",
  });
});

// ============================================
// TEST ROUTE
// ============================================

app.get("/test", (req, res) => {
  res.json({
    message: "Backend connection successful",
  });
});

// ============================================
// QUESTION PAPERS
// ============================================

app.get("/papers", async (req, res) => {
  try {
    const [papers] = await db.promise().execute(
      `SELECT id, semester, title, file_path
       FROM question_paper
       ORDER BY id ASC`
    );

    res.json({ papers });

  } catch (error) {
    console.error("GET PAPERS ERROR:", error);

    res.status(500).json({
      message: "Failed to retrieve question papers",
    });
  }
});

app.get("/papers/:semester", async (req, res) => {
  const semester = req.params.semester;

  if (!/^[1-4]-[1-2]$/.test(semester)) {
    return res.status(400).json({
      message: "Invalid semester",
    });
  }

  try {
    const [papers] = await db.promise().execute(
      `SELECT id, semester, title, file_path
       FROM question_paper
       WHERE semester = ?
       LIMIT 1`,
      [semester]
    );

    if (papers.length === 0) {
      return res.status(404).json({
        message: "Question paper not found",
      });
    }

    const filePath = path.join(
      __dirname,
      papers[0].file_path
    );

    res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) {
        console.error("PDF SEND ERROR:", error);

        res.status(error.statusCode || 500).json({
          message: "Failed to retrieve PDF",
        });
      }
    });

  } catch (error) {
    console.error("GET QUESTION PAPER ERROR:", error);

    res.status(500).json({
      message: "Failed to retrieve PDF",
    });
  }
});

// ============================================
// GET ALL PDFs FROM A SEMESTER FOLDER
// GET /semester-papers/2-1
// ============================================

app.get("/semester-papers/:semester", async (req, res) => {
  try {
    const semester = req.params.semester;

    if (!/^[1-4]-[1-2]$/.test(semester)) {
      return res.status(400).json({
        success: false,
        message: "Invalid semester",
      });
    }

    const folderPath = path.join(
      __dirname,
      "uploads",
      semester
    );

    try {
      await fs.promises.access(folderPath);

    } catch {
      return res.status(404).json({
        success: false,
        message: "Semester folder not found",
      });
    }

    const files = await fs.promises.readdir(
      folderPath,
      { withFileTypes: true }
    );

    const pdfFiles = files
      .filter(
        (file) =>
          file.isFile() &&
          path.extname(file.name).toLowerCase() === ".pdf"
      )
      .map((file) => ({
        name: path.basename(file.name, ".pdf"),
        fileName: file.name,
        fileUrl: `/uploads/${encodeURIComponent(semester)}/${encodeURIComponent(file.name)}`,
      }));

    res.json({
      success: true,
      semester,
      total: pdfFiles.length,
      papers: pdfFiles,
    });

  } catch (error) {
    console.error("GET SEMESTER PAPERS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve semester papers",
    });
  }
});

// ============================================
// SEARCH ALL PDFs ACROSS ALL SEMESTERS
// GET /search-papers?q=dbms
// ============================================

app.get("/search-papers", async (req, res) => {
  try {
    const query =
      typeof req.query.q === "string"
        ? req.query.q.trim().toLowerCase()
        : "";

    const semesters = [
      "1-1", "1-2",
      "2-1", "2-2",
      "3-1", "3-2",
      "4-1", "4-2"
    ];

    let allPapers = [];

    for (const semester of semesters) {
      const folderPath = path.join(
        __dirname,
        "uploads",
        semester
      );

      try {
        const files = await fs.promises.readdir(
          folderPath,
          { withFileTypes: true }
        );

        const pdfFiles = files
          .filter(
            file =>
              file.isFile() &&
              path.extname(file.name).toLowerCase() === ".pdf"
          )
          .map(file => {
            const name = path.basename(
              file.name,
              path.extname(file.name)
            );

            return {
              name,
              fileName: file.name,
              semester,
              fileUrl: `/uploads/${encodeURIComponent(semester)}/${encodeURIComponent(file.name)}`
            };
          });

        allPapers.push(...pdfFiles);

      } catch (error) {
        if (error.code !== "ENOENT") {
          throw error;
        }
      }
    }

    const results = query
      ? allPapers.filter(paper =>
          paper.name.toLowerCase().includes(query) ||
          paper.fileName.toLowerCase().includes(query) ||
          paper.semester.includes(query)
        )
      : allPapers;

    res.json({
      success: true,
      total: results.length,
      papers: results
    });

  } catch (error) {
    console.error("GLOBAL PDF SEARCH ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to search question papers"
    });
  }
});

// ============================================
// SIGNUP
// ============================================

app.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    password.length < 8
  ) {
    return res.status(400).json({
      message: "Name, valid email, and password of at least 8 characters are required",
    });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
        const [existingUsers] = await db.promise().execute(
      "SELECT id FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.promise().execute(
      `INSERT INTO users (name, email, password)
       VALUES (?, ?, ?)`,
      [name.trim(), normalizedEmail, hashedPassword]
    );

    console.log("User registered:", result.insertId);

    res.status(201).json({
      message: "Registration successful",
      user: {
        id: result.insertId,
        name: name.trim(),
        email: normalizedEmail,
        year: null,
        branch: null,
      },
    });

  } catch (error) {
    console.error("SIGNUP ERROR:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    res.status(500).json({
      message: "Signup failed",
    });
  }
});

// ============================================
// LOGIN
// ============================================

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res.status(400).json({
      message: "Email and password are required",
    });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();

    const [users] = await db.promise().execute(
      `SELECT id, name, email, password, year, branch
       FROM users
       WHERE email = ?`,
      [normalizedEmail]
    );

    if (users.length === 0) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const user = users[0];

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    res.json({
      message: "Login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        year: user.year,
        branch: user.branch,
      },
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error);

    res.status(500).json({
      message: "Login failed",
    });
  }
});

// ============================================
// UPDATE ACADEMIC YEAR
// ============================================

app.put("/profile/year", async (req, res) => {
  const { userId, year } = req.body;
  const userIdNumber = Number(userId);

  if (
    !Number.isInteger(userIdNumber) ||
    userIdNumber <= 0 ||
    typeof year !== "string" ||
    !year.trim()
  ) {
    return res.status(400).json({
      message: "Valid userId and year are required",
    });
  }

  try {
    const [result] = await db.promise().execute(
      "UPDATE users SET year = ? WHERE id = ?",
      [year.trim(), userIdNumber]
    );

    if (result.affectedRows === 0) {
      const [users] = await db.promise().execute(
        "SELECT id FROM users WHERE id = ?",
        [userIdNumber]
      );

      if (users.length === 0) {
        return res.status(404).json({
          message: "User not found",
        });
      }
    }

    res.json({
      message: "Academic year updated successfully",
    });

  } catch (error) {
    console.error("UPDATE YEAR ERROR:", error);

    res.status(500).json({
      message: "Failed to update academic year",
    });
  }
});

// ============================================
// UPDATE YEAR AND BRANCH
// ============================================

app.put("/users/:id/academic-details", async (req, res) => {
  const userId = Number(req.params.id);
  const { year, branch } = req.body;

  if (
    !Number.isInteger(userId) ||
    userId <= 0 ||
    typeof year !== "string" ||
    !year.trim() ||
    typeof branch !== "string" ||
    !branch.trim()
  ) {
    return res.status(400).json({
      message: "Valid user ID, year, and branch are required",
    });
  }

  try {
    const [result] = await db.promise().execute(
      `UPDATE users
       SET year = ?, branch = ?
       WHERE id = ?`,
      [year.trim(), branch.trim(), userId]
    );

    if (result.affectedRows === 0) {
      const [users] = await db.promise().execute(
        "SELECT id FROM users WHERE id = ?",
        [userId]
      );

      if (users.length === 0) {
        return res.status(404).json({
          message: "User not found",
        });
      }
    }

    res.json({
      message: "Academic details updated successfully",
      user: {
        id: userId,
        year: year.trim(),
        branch: branch.trim(),
      },
    });

  } catch (error) {
    console.error("UPDATE ACADEMIC DETAILS ERROR:", error);

    res.status(500).json({
      message: "Failed to update academic details",
    });
  }
});

// ============================================
// GET USER PROFILE
// ============================================

app.get("/users/:id", async (req, res) => {
  const userId = Number(req.params.id);

  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({
      message: "Invalid user ID",
    });
  }

  try {
    const [users] = await db.promise().execute(
      `SELECT id, name, email, year, branch
       FROM users
       WHERE id = ?`,
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json({ user: users[0] });

  } catch (error) {
    console.error("GET PROFILE ERROR:", error);

    res.status(500).json({
      message: "Failed to retrieve profile",
    });
  }
});

// ============================================
// ADD FAVORITE
// ============================================

app.post("/favorites", async (req, res) => {
  const userId = Number(req.body.userId);
  const semester = req.body.semester;

  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({
      message: "Invalid user ID",
    });
  }

  if (!/^[1-4]-[1-2]$/.test(semester || "")) {
    return res.status(400).json({
      message: "Invalid semester",
    });
  }

  try {
    const [users] = await db.promise().execute(
      "SELECT id FROM users WHERE id = ?",
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const [papers] = await db.promise().execute(
      "SELECT id FROM question_paper WHERE semester = ?",
      [semester]
    );

    if (papers.length === 0) {
      return res.status(404).json({
        message: "Question paper not found",
      });
    }

    await db.promise().execute(
      `INSERT INTO favorites (user_id, semester)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE semester = VALUES(semester)`,
      [userId, semester]
    );

    res.status(201).json({
      message: "Added to favorites",
      userId,
      semester,
    });

  } catch (error) {
    console.error("ADD FAVORITE ERROR:", error);

    res.status(500).json({
      message: "Failed to add favorite",
    });
  }
});

// ============================================
// GET USER FAVORITES
// ============================================

app.get("/favorites/:userId", async (req, res) => {
  const userId = Number(req.params.userId);

  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({
      message: "Invalid user ID",
    });
  }

  try {
    const [favorites] = await db.promise().execute(
      `SELECT
         f.id AS favorite_id,
         f.semester,
         f.created_at,
         q.title,
         q.file_path
       FROM favorites f
       JOIN question_paper q ON q.semester = f.semester
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC`,
      [userId]
    );

    res.json({ favorites });

  } catch (error) {
    console.error("GET FAVORITES ERROR:", error);

    res.status(500).json({
      message: "Failed to retrieve favorites",
    });
  }
});

// ============================================
// REMOVE FAVORITE
// ============================================

app.delete("/favorites/:userId/:semester", async (req, res) => {
  const userId = Number(req.params.userId);
  const semester = req.params.semester;

  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({
      message: "Invalid user ID",
    });
  }

  if (!/^[1-4]-[1-2]$/.test(semester || "")) {
    return res.status(400).json({
      message: "Invalid semester",
    });
  }

  try {
    const [result] = await db.promise().execute(
      `DELETE FROM favorites
       WHERE user_id = ? AND semester = ?`,
      [userId, semester]
    );

    res.json({
      message: result.affectedRows > 0
        ? "Favorite removed successfully"
        : "Favorite not found",
    });

  } catch (error) {
    console.error("REMOVE FAVORITE ERROR:", error);

    res.status(500).json({
      message: "Failed to remove favorite",
    });
  }
});

// ============================================
// STUDYKARO AI - CREATE TABLES
// ============================================

async function initializeAiTables() {
  try {
    await db.promise().execute(`
      CREATE TABLE IF NOT EXISTS ai_conversations (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(255) NOT NULL DEFAULT 'New Chat',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_ai_user_updated (user_id, updated_at)
      ) ENGINE=InnoDB
    `);

    await db.promise().execute(`
      CREATE TABLE IF NOT EXISTS ai_messages (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        conversation_id INT NOT NULL,
        role ENUM('user', 'assistant') NOT NULL,
        content LONGTEXT NOT NULL,
        image_path VARCHAR(500) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_ai_conversation (conversation_id),
        CONSTRAINT fk_ai_conversation
          FOREIGN KEY (conversation_id)
          REFERENCES ai_conversations(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);

    try {
      await db.promise().execute(
        "ALTER TABLE ai_messages ADD COLUMN image_path VARCHAR(500) NULL"
      );

    } catch (migrationError) {
      if (migrationError.code !== "ER_DUP_FIELDNAME") {
        throw migrationError;
      }
    }

    console.log("StudyKaro AI tables are ready");

  } catch (error) {
    console.error("AI TABLE INITIALIZATION ERROR:", error.message);
  }
}
// ============================================
// CREATE NEW AI CONVERSATION
// POST /ai/conversations
// ============================================

app.post("/ai/conversations", async (req, res) => {
  try {
    const userId = Number(req.body.userId);

    const title =
      typeof req.body.title === "string" && req.body.title.trim()
        ? req.body.title.trim().slice(0, 255)
        : "New Chat";

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid userId is required",
      });
    }

    const [users] = await db.promise().execute(
      "SELECT id FROM users WHERE id = ? LIMIT 1",
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const [result] = await db.promise().execute(
      `INSERT INTO ai_conversations (user_id, title)
       VALUES (?, ?)`,
      [userId, title]
    );

    res.status(201).json({
      success: true,
      conversationId: result.insertId,
      conversation: {
        id: result.insertId,
        user_id: userId,
        title,
      },
    });

  } catch (error) {
    console.error("CREATE CONVERSATION ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create conversation",
      error: error.message,
    });
  }
});

// ============================================
// GET AI CONVERSATIONS
// GET /ai/conversations?userId=1
// ============================================

app.get("/ai/conversations", async (req, res) => {
  try {
    const userId = Number(req.query.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid userId is required",
      });
    }

    const [conversations] = await db.promise().execute(
      `SELECT id, user_id, title, created_at, updated_at
       FROM ai_conversations
       WHERE user_id = ?
       ORDER BY updated_at DESC, id DESC`,
      [userId]
    );

    res.json({
      success: true,
      conversations,
    });

  } catch (error) {
    console.error("GET CONVERSATIONS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load conversations",
      error: error.message,
    });
  }
});

// ============================================
// GET MESSAGES OF A CONVERSATION
// GET /ai/conversations/:id/messages?userId=1
// ============================================

app.get("/ai/conversations/:id/messages", async (req, res) => {
  try {
    const conversationId = Number(req.params.id);
    const userId = Number(req.query.userId);

    if (
      !Number.isInteger(conversationId) ||
      conversationId <= 0 ||
      !Number.isInteger(userId) ||
      userId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid conversation ID and userId are required",
      });
    }

    const [conversations] = await db.promise().execute(
      `SELECT id
       FROM ai_conversations
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [conversationId, userId]
    );

    if (conversations.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const [messages] = await db.promise().execute(
      `SELECT id, conversation_id, role, content, image_path, created_at
       FROM ai_messages
       WHERE conversation_id = ?
       ORDER BY id ASC`,
      [conversationId]
    );

    res.json({
      success: true,
      messages,
    });

  } catch (error) {
    console.error("GET AI MESSAGES ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load messages",
      error: error.message,
    });
  }
});

// ============================================
// SEND MESSAGE TO OLLAMA
// POST /ai/chat
// ============================================

app.post("/ai/chat", uploadAiImage.single("image"), async (req, res) => {
  try {
    const userId = Number(req.body.userId);
    const conversationId = Number(req.body.conversationId);

    const typedMessage =
      typeof req.body.message === "string"
        ? req.body.message.trim()
        : "";

    if (
      !Number.isInteger(userId) ||
      userId <= 0 ||
      !Number.isInteger(conversationId) ||
      conversationId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid userId and conversationId are required",
      });
    }

    if (!typedMessage && !req.file) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message or attach an image",
      });
    }

    const message = typedMessage ||
      "Please analyze this image and explain what you see.";

    const imagePath = req.file
      ? `/uploads/ai-images/${req.file.filename}`
      : null;

    const [conversations] = await db.promise().execute(
      `SELECT id, title FROM ai_conversations
       WHERE id = ? AND user_id = ? LIMIT 1`,
      [conversationId, userId]
    );

    if (conversations.length === 0) {
      if (req.file) {
        await fs.promises.unlink(req.file.path).catch(() => {});
      }

      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const [previousMessages] = await db.promise().execute(
      `SELECT role, content, image_path
       FROM ai_messages
       WHERE conversation_id = ?
       ORDER BY id DESC LIMIT 10`,
      [conversationId]
    );

    previousMessages.reverse();

    const ollamaMessages = [
      {
        role: "system",
        content:
          "You are StudyKaro AI, a helpful engineering study assistant. Carefully inspect uploaded images, explain diagrams and study material when readable, and say when something is unclear."
      }
    ];

    for (const previous of previousMessages) {
      const oldMessage = {
        role: previous.role,
        content: previous.content
      };

      if (previous.image_path) {
        const oldImagePath = path.join(
          __dirname,
          previous.image_path.replace(/^\/uploads\//, "uploads/")
        );

        try {
          oldMessage.images = [
            (
              await fs.promises.readFile(oldImagePath)
            ).toString("base64")
          ];

        } catch (imageReadError) {
          console.warn(
            "Could not load an earlier chat image:",
            imageReadError.message
          );
        }
      }

      ollamaMessages.push(oldMessage);
    }

    const currentUserMessage = {
      role: "user",
      content: message
    };

    if (req.file) {
      currentUserMessage.images = [
        (
          await fs.promises.readFile(req.file.path)
        ).toString("base64")
      ];
    }

    ollamaMessages.push(currentUserMessage);

    const ollamaResponse = await fetch(
      "http://127.0.0.1:11434/api/chat",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },

       body: JSON.stringify({
    model: "qwen3.5:4b",
    messages: ollamaMessages,
    stream: false,
    think: false,
    keep_alive: "30m",

    options: {
        temperature: 0.4,
        num_predict: 512,
        num_ctx: 2048
    }
})
      }
    );

    if (!ollamaResponse.ok) {
      const details = await ollamaResponse.text();

      console.error("OLLAMA ERROR:", details);

      return res.status(502).json({
        success: false,
        message: "Ollama failed to generate a response",
        error: details,
      });
    }

    const ollamaData = await ollamaResponse.json();
    console.log("OLLAMA RESPONSE:", JSON.stringify(ollamaData, null, 2));

console.log("OLLAMA CONTENT:", ollamaData?.message?.content);

console.log("OLLAMA THINKING:", ollamaData?.message?.thinking);

    const reply = ollamaData?.message?.content?.trim();
if (!reply) {
    console.error("EMPTY OLLAMA RESPONSE:", ollamaData);

    return res.status(502).json({
        success: false,
        message: "Ollama returned an empty response",
        details: {
            done: ollamaData?.done,
            done_reason: ollamaData?.done_reason,
            model: ollamaData?.model,
            thinking: ollamaData?.message?.thinking,
        },
    });
}

    // SAVE USER MESSAGE
    await db.promise().execute(
      `INSERT INTO ai_messages
       (conversation_id, role, content, image_path)
       VALUES (?, 'user', ?, ?)`,
      [conversationId, typedMessage, imagePath]
    );

    // SAVE AI RESPONSE
    await db.promise().execute(
      `INSERT INTO ai_messages
       (conversation_id, role, content, image_path)
       VALUES (?, 'assistant', ?, NULL)`,
      [conversationId, reply]
    );

    const title = typedMessage || "Image question";

    await db.promise().execute(
      `UPDATE ai_conversations
       SET title = CASE WHEN title = 'New Chat' THEN ? ELSE title END,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?`,
      [title.slice(0, 60), conversationId, userId]
    );

    return res.json({
      success: true,
      reply,
      conversationId,
      imagePath,
    });

  } catch (error) {
    console.error("STUDYKARO AI CHAT ERROR:", error);

    res.status(500).json({
      success: false,
      message: "StudyKaro AI request failed",
      error: error.message,
    });
  }
});

// ============================================
// DELETE AI CONVERSATION
// DELETE /ai/conversations/:id?userId=1
// ============================================

app.delete("/ai/conversations/:id", async (req, res) => {
  try {
    const conversationId = Number(req.params.id);
    const userId = Number(req.query.userId);

    if (
      !Number.isInteger(conversationId) ||
      conversationId <= 0 ||
      !Number.isInteger(userId) ||
      userId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid conversation ID and userId are required",
      });
    }

    const [result] = await db.promise().execute(
      `DELETE FROM ai_conversations
       WHERE id = ? AND user_id = ?`,
      [conversationId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    res.json({
      success: true,
      message: "Conversation deleted successfully",
    });

  } catch (error) {
    console.error("DELETE CONVERSATION ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete conversation",
      error: error.message,
    });
  }
});

// ============================================
// MULTER ERROR HANDLER
// ============================================

app.use((error, req, res, next) => {
  if (
    error instanceof multer.MulterError ||
    (
      error &&
      error.message &&
      error.message.startsWith("Only JPG")
    )
  ) {
    return res.status(
      error.code === "LIMIT_FILE_SIZE" ? 413 : 400
    ).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "Image must be smaller than 8 MB"
          : error.message,
    });
  }

  next(error);
});

// ============================================
// 404 HANDLER
// KEEP THIS AFTER ALL ROUTES
// ============================================

app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, "0.0.0.0", () => {
  console.log(`StudyKaro backend running on port ${PORT}`);
  console.log("Network access enabled");
});