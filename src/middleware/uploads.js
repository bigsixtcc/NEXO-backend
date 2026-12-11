import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary.js";

const storage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "nexo/servicos",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [{ width: 1600, crop: "limit", quality: "auto" }]
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB por arquivo
    fileFilter: (req, file, cb) =>
        cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
});
console.log("UPLOAD CLOUDINARY CARREGADO");
export default upload;