import multer from "multer";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxFileMb * 1024 * 1024,
  },
  fileFilter(_req, file, cb) {
    const type = file.mimetype;

    if (
      type.startsWith("audio/") ||
      type.startsWith("video/") ||
      type.startsWith("image/")
    ) {
      return cb(null, true);
    }

    return cb(
      new AppError(`Unsupported file type: ${type}`, 415)
    );
  },
});