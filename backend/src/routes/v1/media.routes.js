import { Router } from 'express';
import multer from 'multer';
import { MediaController } from '../../controllers/media.controller.js';
import { auth } from '../../middleware/auth/index.js';

const router = Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 50 * 1024 * 1024, // 50MB (supports reels videos & product/review media)
    },
});

const reviewUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 25 * 1024 * 1024, // 25MB for customer review images & videos
    },
    fileFilter: (_req, file, cb) => {
        if (file.mimetype?.startsWith('image/') || file.mimetype?.startsWith('video/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image and video files are allowed'));
        }
    },
});

router.get('/status', MediaController.getMediaStorageStatus);
router.post('/upload', auth({ role: ['superadmin'] }), upload.single('file'), MediaController.uploadMediaFile);
router.post('/upload-multiple', auth({ role: ['superadmin'] }), upload.array('files', 10), MediaController.uploadMultipleMediaFiles);
router.post('/upload-review', auth({ role: ['member'] }), reviewUpload.single('file'), MediaController.uploadReviewMediaFile);
router.get('/file/:folder/:filename', MediaController.serveMediaFallback);
router.get('/file/:folder/:id/:filename', MediaController.serveMediaFallback);

export default router;
