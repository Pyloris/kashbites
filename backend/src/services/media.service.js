import {
    uploadToMinIO,
    uploadImageVariantsToMinIO,
    getFallbackMediaObject,
    getMinIOStatus,
} from '../config/minio.js';
import { generateImageVariants } from '../utils/image-optimizer.js';
import { ApiError } from '../errors/api-error.js';

export class MediaService {
    static async upload({ file, folder = 'reviews' }) {
        if (!file) {
            throw ApiError.badRequest('No image file provided');
        }

        const variants = await generateImageVariants(file.buffer, file.mimetype);
        if (variants) {
            return uploadImageVariantsToMinIO(folder, file.originalname, variants);
        }

        return uploadToMinIO(folder, file.originalname, file.buffer, file.mimetype);
    }

    static async uploadMultiple({ files, folder = 'products' }) {
        if (!Array.isArray(files) || files.length === 0) {
            throw ApiError.badRequest('No image files provided for upload');
        }

        const uploadPromises = files.map((file) =>
            MediaService.upload({ file, folder })
        );

        const uploadedList = await Promise.all(uploadPromises);
        return uploadedList;
    }

    static getFile({ folder, id, filename }) {
        const objectKey = id ? `${folder}/${id}/${filename}` : `${folder}/${filename}`;
        const item = getFallbackMediaObject(objectKey);
        if (!item) {
            throw ApiError.notFound('Media object not found');
        }
        return item;
    }

    static getStatus() {
        return getMinIOStatus();
    }
}

export default MediaService;
