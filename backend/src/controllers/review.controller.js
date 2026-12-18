import { catchError } from '../errors/catch-error.js';
import { ApiResponse } from '../utils/api-response.js';
import { ReviewService } from '../services/review.service.js';

export class ReviewController {
    static getTopReviews = catchError(async (req, res) => {
        const { limit } = req.query;
        const reviews = await ReviewService.getTop({ limit });
        return ApiResponse.success(res, reviews, 'Top reviews retrieved successfully');
    });

    static getReviewsByProduct = catchError(async (req, res) => {
        const { productId } = req.params;
        const reviews = await ReviewService.getByProductId({ productId });
        return ApiResponse.success(res, reviews, 'Reviews retrieved successfully');
    });

    static createReview = catchError(async (req, res) => {
        const { productId, rating, title, comment, images, videos } = req.body;
        const review = await ReviewService.create({
            productId,
            userId: req.user?.id,
            fallbackName: req.user?.name,
            rating,
            title,
            comment,
            images,
            videos,
        });
        return ApiResponse.created(res, review, 'Review submitted successfully');
    });
}

// Named exports for backward compatibility
export const getTopReviews = ReviewController.getTopReviews;
export const getReviewsByProduct = ReviewController.getReviewsByProduct;
export const createReview = ReviewController.createReview;

export default ReviewController;
