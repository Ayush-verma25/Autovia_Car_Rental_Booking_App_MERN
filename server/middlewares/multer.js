import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 4 * 1024 * 1024,
    fieldSize: 64 * 1024,
    fields: 2,
    files: 1,
  },
});

export default upload;
