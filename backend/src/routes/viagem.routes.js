import { Router } from 'express';
import * as controller from '../controllers/viagem.controller.js';

const router = Router();
router.get('/relatorio/opcoes', controller.reportOptions);
router.get('/relatorio', controller.report);
router.get('/opcoes-formulario', controller.options);
router.get('/', controller.list);
router.get('/:codigo', controller.get);
router.post('/', controller.create);
router.put('/:codigo', controller.update);
router.delete('/:codigo', controller.remove);
export default router;
