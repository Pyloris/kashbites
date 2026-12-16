import { describe, it } from 'node:test';
import assert from 'node:assert';
import sharp from 'sharp';
import { generateImageVariants, IMAGE_VARIANTS } from '../src/utils/image-optimizer.js';
import { MediaService } from '../src/services/media.service.js';

describe('Media Image Optimization Suite', () => {
    it('generates thumb, card, and full WebP variants within configured dimensions', async () => {
        // Create a 2000x2000 raw PNG buffer with noisy gradient so compression is meaningful
        const width = 2000;
        const height = 2000;
        const rawPng = await sharp({
            create: {
                width,
                height,
                channels: 3,
                background: { r: 180, g: 120, b: 60 },
            },
        })
            .png({ compressionLevel: 0 })
            .toBuffer();

        const variants = await generateImageVariants(rawPng, 'image/png');
        assert.ok(variants, 'Variants should be generated for valid PNG');
        assert.ok(variants.thumb && variants.card && variants.full);

        for (const [name, buf] of Object.entries(variants)) {
            const meta = await sharp(buf).metadata();
            assert.strictEqual(meta.format, 'webp');
            assert.ok(
                meta.width <= IMAGE_VARIANTS[name].width,
                `${name} width (${meta.width}) should be <= ${IMAGE_VARIANTS[name].width}`
            );
            assert.ok(buf.length < rawPng.length, `${name} WebP should be smaller than raw PNG`);
        }
    });

    it('returns null gracefully for non-image mock buffers', async () => {
        const mockBuf = Buffer.from('mock-binary-data-1');
        const variants = await generateImageVariants(mockBuf, 'image/jpeg');
        assert.strictEqual(variants, null);
    });

    it('MediaService.upload returns variant URLs for real images', async () => {
        const samplePng = await sharp({
            create: {
                width: 800,
                height: 800,
                channels: 3,
                background: { r: 30, g: 90, b: 60 },
            },
        })
            .png()
            .toBuffer();

        const result = await MediaService.upload({
            file: {
                originalname: 'pistachio-pack.png',
                buffer: samplePng,
                mimetype: 'image/png',
            },
            folder: 'products',
        });

        assert.ok(result.url.endsWith('/full.webp'), `Expected /full.webp URL, got ${result.url}`);
        assert.ok(result.variants, 'Expected variants object in upload response');
        assert.ok(result.variants.thumb.endsWith('/thumb.webp'));
        assert.ok(result.variants.card.endsWith('/card.webp'));
        assert.ok(result.variants.full.endsWith('/full.webp'));
    });
});
