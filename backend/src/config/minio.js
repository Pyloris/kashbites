import * as Minio from 'minio';
import crypto from 'node:crypto';
import path from 'node:path';
import { appConfig } from './app-config.js';

export const MINIO_BUCKET = appConfig.MINIO_BUCKET_NAME;
export const CACHE_CONTROL_IMMUTABLE = 'public, max-age=31536000, immutable';

export const minioClient = new Minio.Client({
    endPoint: appConfig.MINIO_ENDPOINT,
    port: appConfig.MINIO_PORT,
    useSSL: appConfig.MINIO_USE_SSL,
    accessKey: appConfig.MINIO_ACCESS_KEY,
    secretKey: appConfig.MINIO_SECRET_KEY,
});

let isMinioReady = false;
// In-memory fallback media store when running without Docker MinIO daemon
const inMemoryMediaStore = new Map();

export const initMinIO = async () => {
    try {
        const exists = await Promise.race([
            minioClient.bucketExists(MINIO_BUCKET),
            new Promise((_, reject) => setTimeout(() => reject(new Error('MinIO connection timeout')), 2000)),
        ]);
        if (!exists) {
            await minioClient.makeBucket(MINIO_BUCKET, 'us-east-1');
            const publicPolicy = {
                Version: '2012-10-17',
                Statement: [
                    {
                        Effect: 'Allow',
                        Principal: { AWS: ['*'] },
                        Action: ['s3:GetObject'],
                        Resource: [`arn:aws:s3:::${MINIO_BUCKET}/*`],
                    },
                ],
            };
            await minioClient.setBucketPolicy(MINIO_BUCKET, JSON.stringify(publicPolicy));
        }
        isMinioReady = true;
        console.log(`[MinIO] Connected and bucket '${MINIO_BUCKET}' is ready at ${appConfig.MINIO_PUBLIC_URL}`);
        return true;
    } catch (error) {
        isMinioReady = false;
        console.warn(`[MinIO] MinIO daemon not reachable at ${appConfig.MINIO_ENDPOINT}:${appConfig.MINIO_PORT}. Using local Express media proxy fallback.`);
        return false;
    }
};

export const getMinIOStatus = () => ({
    connected: isMinioReady,
    bucket: MINIO_BUCKET,
    endpoint: `${appConfig.MINIO_ENDPOINT}:${appConfig.MINIO_PORT}`,
    provider: isMinioReady ? 'MinIO S3 Object Storage' : 'Express Static Media Proxy (MinIO Fallback)',
});

const ABSOLUTE_LOCALHOST_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i;

const buildObjectUrl = (objectKey) => {
    if (isMinioReady) {
        const publicBase = String(appConfig.MINIO_PUBLIC_URL || '').replace(/\/+$/, '');
        const normalizedBase =
            publicBase && !ABSOLUTE_LOCALHOST_RE.test(publicBase)
                ? publicBase.replace(/^http:\/\//i, 'https://')
                : publicBase;
        return `${normalizedBase}/${MINIO_BUCKET}/${objectKey}`;
    }
    return `/api/media/file/${objectKey}`;
};

const putSingleObject = async (objectKey, buffer, mimeType) => {
    if (isMinioReady) {
        await minioClient.putObject(MINIO_BUCKET, objectKey, buffer, buffer.length, {
            'Content-Type': mimeType,
            'Cache-Control': CACHE_CONTROL_IMMUTABLE,
        });
        return {
            url: buildObjectUrl(objectKey),
            objectKey,
            storage: 'minio',
        };
    }
    inMemoryMediaStore.set(objectKey, { buffer, mimeType });
    return {
        url: buildObjectUrl(objectKey),
        objectKey,
        storage: 'local-fallback',
    };
};

/**
 * Uploads a single raw file buffer to MinIO under a folder prefix (e.g. 'products', 'reviews')
 */
export const uploadToMinIO = async (folder, originalName, buffer, mimeType) => {
    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectKey = `${folder}/${Date.now()}-${safeName}`;
    return putSingleObject(objectKey, buffer, mimeType);
};

/**
 * Uploads responsive WebP variants (thumb, card, full) for an image under a deterministic directory prefix.
 * Returns { url: fullUrl, objectKey: fullKey, storage, variants: { thumb, card, full } }.
 */
export const uploadImageVariantsToMinIO = async (folder, originalName, variantsMap) => {
    const parsed = path.parse(originalName || 'image');
    const safeStem = (parsed.name || 'image').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
    const uniquePrefix = `${folder}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeStem}`;

    const uploadedEntries = await Promise.all(
        Object.entries(variantsMap).map(async ([variantName, buffer]) => {
            const objectKey = `${uniquePrefix}/${variantName}.webp`;
            const res = await putSingleObject(objectKey, buffer, 'image/webp');
            return [variantName, res];
        })
    );

    const results = Object.fromEntries(uploadedEntries);
    const primary = results.full || Object.values(results)[0];

    return {
        url: primary.url,
        objectKey: primary.objectKey,
        storage: primary.storage,
        variants: Object.fromEntries(
            Object.entries(results).map(([k, v]) => [k, v.url])
        ),
    };
};

export const getObjectBufferFromMinIO = async (objectKey) => {
    const stream = await minioClient.getObject(MINIO_BUCKET, objectKey);
    const chunks = [];
    for await (const chunk of stream) {
        chunks.push(chunk);
    }
    return Buffer.concat(chunks);
};

export const deleteFromMinIO = async (objectKey) => {
    if (!isMinioReady) {
        inMemoryMediaStore.delete(objectKey);
        return;
    }
    await minioClient.removeObject(MINIO_BUCKET, objectKey);
};

export const getFallbackMediaObject = (objectKey) => {
    return inMemoryMediaStore.get(objectKey) || null;
};

export default {
    minioClient,
    MINIO_BUCKET,
    CACHE_CONTROL_IMMUTABLE,
    initMinIO,
    getMinIOStatus,
    uploadToMinIO,
    uploadImageVariantsToMinIO,
    getObjectBufferFromMinIO,
    deleteFromMinIO,
    getFallbackMediaObject,
};
