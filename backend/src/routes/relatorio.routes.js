import { Router } from 'express';
import * as controller from '../controllers/relatorio.controller.js';

const router = Router();
router.get('/alunos/opcoes', controller.alunosOptions);
router.get('/alunos', controller.alunos);
router.get('/sntransescolar/opcoes', controller.snTransEscolarOptions);
router.get('/sntransescolar/:slug.csv', controller.snTransEscolarCsv);
router.get('/sntransescolar/:slug', controller.snTransEscolar);
router.get('/titulos-a-pagar', controller.titulosPagar);
router.get('/operacional', controller.operacional);
router.get('/operacional.csv', controller.operacionalCsv);
export default router;
