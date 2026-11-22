import { Router } from 'express';
import * as controller from '../controllers/credor.controller.js';

const router = Router();
router.get('/', controller.list);
router.get('/proximo-codigo', controller.nextCode);
router.get('/:conta', controller.get);
router.post('/', controller.create);
router.put('/:conta', controller.update);
router.delete('/:conta', controller.remove);
export default router;
