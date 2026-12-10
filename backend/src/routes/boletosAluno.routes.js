import { Router } from 'express';
import * as controller from '../controllers/boletosAluno.controller.js';

const router = Router();
router.get('/alunos', controller.listAlunos);
router.get('/relatorio', controller.reportAll);
router.post('/gerar', controller.generate);
router.get('/aluno/:aluno/titulos', controller.listTitles);
router.get('/aluno/:aluno/relatorio', controller.report);
router.post('/titulo/:id/pagamento', controller.payment);
router.delete('/titulo/:id', controller.remove);
export default router;