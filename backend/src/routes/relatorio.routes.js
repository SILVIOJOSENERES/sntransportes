import { Router } from 'express';
import * as controller from '../controllers/relatorio.controller.js';

const router = Router();
router.get('/operacional', controller.operacional);
router.get('/operacional.csv', controller.operacionalCsv);
export default router;
