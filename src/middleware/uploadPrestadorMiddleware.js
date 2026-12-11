import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary.js";

const storage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "nexo/prestadores",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [{ width: 400, height: 400, crop: "fill", gravity: "auto" }]
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 } // 2MB
}).single("imagem"); // nome do campo no FormData

// Envolve o multer para devolver erro 400 em vez de estourar 500
const uploadImagemPerfil = (req, res, next) => {
    upload(req, res, (err) => {
        if (err) {
            if (err.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({ erro: "A imagem deve ter no máximo 2MB" });
            }
            return res.status(400).json({ erro: "Imagem inválida. Use jpg, png ou webp" });
        }
        next();
    });
};

export default uploadImagemPerfil;