import { catchError } from '../errors/catch-error.js';
import { ApiResponse } from '../utils/api-response.js';
import { ReelService } from '../services/reel.service.js';

export class ReelController {
    static getPublicReels = catchError(async (req, res) => {
        const reels = await ReelService.getPublicReels({ limit: req.query?.limit });
        return ApiResponse.success(res, reels, 'Reels retrieved successfully');
    });

    static adminGetReels = catchError(async (_req, res) => {
        const reels = await ReelService.adminGetAll();
        return ApiResponse.success(res, reels, 'Admin reels retrieved successfully');
    });

    static adminCreateReel = catchError(async (req, res) => {
        const reel = await ReelService.adminCreate(req.body);
        return ApiResponse.created(res, reel, 'Reel created successfully');
    });

    static adminUpdateReel = catchError(async (req, res) => {
        const reel = await ReelService.adminUpdate({ id: req.params.id, payload: req.body });
        return ApiResponse.success(res, reel, 'Reel updated successfully');
    });

    static adminDeleteReel = catchError(async (req, res) => {
        const result = await ReelService.adminDelete({ id: req.params.id });
        return ApiResponse.success(res, result, 'Reel deleted successfully');
    });
}

export default ReelController;
