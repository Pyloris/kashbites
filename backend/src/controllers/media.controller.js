import { catchError } from '../errors/catch-error.js';
import { ApiResponse } from '../utils/api-response.js';
import { MediaService } from '../services/media.service.js';

export class MediaController {
    static uploadMediaFile = catchError(async (req, res) => {
        const file = req.file || (Array.isArray(req.files) ? req.files[0] : null);
        const folder = req.body.folder || 'reviews';
        const uploaded = await MediaService.upload({ file, folder });
        return ApiResponse.created(res, uploaded, 'Media uploaded successfully');
    });

    static uploadReviewMediaFile = catchError(async (req, res) => {
        const file = req.file || (Array.isArray(req.files) ? req.files[0] : null);
        const uploaded = await MediaService.upload({ file, folder: 'reviews' });
        return ApiResponse.created(res, uploaded, 'Review media uploaded successfully');
    });

    static uploadMultipleMediaFiles = catchError(async (req, res) => {
        const files = Array.isArray(req.files)
            ? req.files
            : req.file
            ? [req.file]
            : [];
        const folder = req.body.folder || 'products';
        const uploaded = await MediaService.uploadMultiple({ files, folder });
        return ApiResponse.created(res, uploaded, 'Media files uploaded successfully');
    });

    static serveMediaFallback = catchError(async (req, res) => {
        const { folder, id, filename } = req.params;
        const item = MediaService.getFile({ folder, id, filename });
        res.setHeader('Content-Type', item.mimeType);
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.send(item.buffer);
    });

    static getMediaStorageStatus = catchError(async (_req, res) => {
        const status = MediaService.getStatus();
        return ApiResponse.success(res, status, 'Media storage status retrieved');
    });
}

// Named exports for backward compatibility
export const uploadMediaFile = MediaController.uploadMediaFile;
export const uploadMultipleMediaFiles = MediaController.uploadMultipleMediaFiles;
export const serveMediaFallback = MediaController.serveMediaFallback;
export const getMediaStorageStatus = MediaController.getMediaStorageStatus;

export default MediaController;
