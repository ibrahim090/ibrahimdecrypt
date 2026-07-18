import express from "express";
import path from "path";
import multer from "multer";
import { spawn } from "child_process";
import fs from "fs";
import os from "os";

const upload = multer({ dest: os.tmpdir() });
const app = express();
const PORT = 3000;

app.use(express.json());

const SCRIPT_MAP: Record<string, string> = {
  dt: "DARKTUNNEL.py",
  hc: "HTTPCUSTOM.py",
  ehi: "HTTPINJECTOR.py",
  npv: "NPVTUNNEL.py",
  ssc: "SSCCUSTOM.py",
};

app.post("/api/decrypt", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  const { originalname, path: tempPath } = req.file;
  
  // Basic heuristic: check extension
  const ext = originalname.split(".").pop()?.toLowerCase() || "";
  let scriptName = "";

  if (ext === "dt" || ext === "dark") {
    scriptName = SCRIPT_MAP.dt;
  } else if (ext === "hc") {
    scriptName = SCRIPT_MAP.hc;
  } else if (ext === "ehi") {
    scriptName = SCRIPT_MAP.ehi;
  } else if (ext === "ssc") {
    scriptName = SCRIPT_MAP.ssc;
  } else if (ext === "npv" || ext === "npvt") {
    scriptName = SCRIPT_MAP.npv;
  } else {
    // Try to auto-detect by matching contents or just trying all of them
    // But for now, we'll require the frontend to pass the type if extension is unknown
    const requestedType = req.body.type as string;
    if (requestedType && SCRIPT_MAP[requestedType]) {
       scriptName = SCRIPT_MAP[requestedType];
    } else {
       return res.status(400).json({ error: "Unsupported file extension and no type provided." });
    }
  }

  const scriptPath = path.join(process.cwd(), "src/scripts", scriptName);

  if (!fs.existsSync(scriptPath)) {
     return res.status(500).json({ error: `Script not found: ${scriptName}` });
  }

  const pythonProcess = spawn("python3", [scriptPath, tempPath]);

  let stdoutData = "";
  let stderrData = "";

  pythonProcess.stdout.on("data", (data) => {
    stdoutData += data.toString();
  });

  pythonProcess.stderr.on("data", (data) => {
    stderrData += data.toString();
  });

  pythonProcess.on("close", (code) => {
    // Clean up uploaded file
    fs.unlink(tempPath, () => {});

    if (code !== 0 || !stdoutData.trim()) {
      return res.status(500).json({ 
        error: "Decryption failed", 
        details: stderrData || stdoutData || "Unknown error"
      });
    }

    try {
      // Find the first JSON-like string (to avoid warnings printed by python/pip)
      const output = stdoutData.trim();
      const match = output.match(/(\{|\[)[\s\S]*(\}|\])/);
      const cleanJsonStr = match ? match[0] : output;
      
      const parsed = JSON.parse(cleanJsonStr);
      res.json(parsed);
    } catch (e: any) {
      res.status(500).json({ error: "Failed to parse decrypted output", details: stdoutData });
    }
  });
});

// Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
