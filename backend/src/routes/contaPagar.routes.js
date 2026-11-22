import { Router } from 'express';
import * as controller from '../controllers/contaPagar.controller.js';

const router = Router();
router.get('/', controller.list);
router.post('/credor/:conta', controller.create);
router.get('/:id', controller.get);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);
export default router;
