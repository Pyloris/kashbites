import { Router } from 'express';
import { ReelController } from '../../controllers/reel.controller.js';

const router = Router();

router.get('/', ReelController.getPublicReels);

export default router;
