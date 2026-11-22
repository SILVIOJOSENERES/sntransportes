import { Router } from 'express';
import * as controller from '../controllers/empresa.controller.js';

const router = Router();
router.get('/', controller.get);
router.put('/', controller.save);
export default router;
