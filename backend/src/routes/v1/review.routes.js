import { Router } from 'express';
import { ReviewController } from '../../controllers/review.controller.js';
import { auth } from '../../middleware/auth/index.js';

const router = Router();

router.get('/top', ReviewController.getTopReviews);
router.get('/:productId', ReviewController.getReviewsByProduct);
router.post('/', auth({ role: ['member'] }), ReviewController.createReview);

export default router;
