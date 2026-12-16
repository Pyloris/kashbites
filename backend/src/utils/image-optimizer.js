import sharp from 'sharp';

export const IMAGE_VARIANTS = {
    thumb: { width: 320, quality: 78 },
    card: { width: 640, quality: 80 },
    full: { width: 1400, height: 1400, quality: 82 },
};

const OPTIMIZABLE_MIME_TYPES = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/avif',
    'image/tiff',
]);

/**
 * Checks whether a given MIME type and buffer can be processed by Sharp.
 */
export const isOptimizableImage = (mimeType, buffer) => {
    if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 12) {
        return false;
    }
    if (mimeType && !OPTIMIZABLE_MIME_TYPES.has(mimeType.toLowerCase())) {
        return false;
    }
    return true;
};

/**
 * Generates responsive WebP variants (thumb, card, full) from an input image buffer.
 * Auto-rotates based on EXIF orientation and strips metadata to minimize payload.
 * Returns null if the buffer is not a valid raster image (e.g., mock test data).
 */
export const generateImageVariants = async (buffer, mimeType = '') => {
    if (!isOptimizableImage(mimeType, buffer)) {
        return null;
    }

    try {
        // Probe metadata first so non-image mock buffers fail fast
        await sharp(buffer).metadata();

        const entries = await Promise.all(
            Object.entries(IMAGE_VARIANTS).map(async ([name, cfg]) => {
                const resizeOptions = {
                    width: cfg.width,
                    height: cfg.height,
                    fit: 'inside',
                    withoutEnlargement: true,
                };

                const optimizedBuffer = await sharp(buffer)
                    .rotate()
                    .resize(resizeOptions)
                    .webp({
                        quality: cfg.quality,
                        effort: 4,
                        smartSubsample: true,
                    })
                    .toBuffer();

                return [name, optimizedBuffer];
            })
        );

        return Object.fromEntries(entries);
    } catch {
        return null;
    }
};

export default {
    IMAGE_VARIANTS,
    isOptimizableImage,
    generateImageVariants,
};
