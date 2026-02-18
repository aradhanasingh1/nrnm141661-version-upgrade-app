import multer from "multer";
import path from "path";
import fs from "fs";
import { Request } from "express";

// 🔥 Absolute uploads path
const uploadDir = path.join(process.cwd(), "uploads");

// ✅ Create uploads folder automatically if not exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: function (
    req: Request,
    file: Express.Multer.File,
    cb
  ) {
    cb(null, uploadDir);
  },
  filename: function (
    req: Request,
    file: Express.Multer.File,
    cb
  ) {
    const uniqueSuffix =
      Date.now() + "-" + Math.round(Math.random() * 1e9);

    cb(
      null,
      uniqueSuffix + path.extname(file.originalname)
    );
  },
});

const upload = multer({ storage });

export default upload;
