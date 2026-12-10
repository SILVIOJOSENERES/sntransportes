import { Router } from 'express';
import { requireSuperuser } from '../middleware/auth.middleware.js';
import * as controller from '../controllers/usuario.controller.js';

const router = Router();
router.get('/', controller.list);
router.use(requireSuperuser);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);
export default router;