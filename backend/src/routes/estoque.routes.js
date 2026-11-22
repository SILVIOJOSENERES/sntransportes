import { Router } from 'express';
import * as controller from '../controllers/estoque.controller.js';

const router = Router();
router.get('/dashboard', controller.dashboard);
router.get('/movimentos', controller.movements);
router.get('/opcoes-formulario', controller.options);
router.post('/movimentos', controller.createMovement);
router.get('/produto/:codigo/configuracao', controller.getConfig);
router.put('/produto/:codigo/configuracao', controller.saveConfig);
export default router;
