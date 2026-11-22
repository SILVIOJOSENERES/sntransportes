import { Router } from 'express';
import * as controller from '../controllers/produto.controller.js';

const router = Router();
router.get('/', controller.list);
router.get('/:codigo', controller.get);
router.post('/', controller.create);
router.put('/:codigo', controller.update);
router.delete('/:codigo', controller.remove);
export default router;
