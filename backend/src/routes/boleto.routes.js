import { Router } from 'express';
import * as controller from '../controllers/boleto.controller.js';

const router = Router();
router.get('/', controller.list);
router.get('/imprimir', controller.printQueue);
router.get('/baixa', controller.searchTitle);
router.post('/baixa/:id/confirmar', controller.confirmPayment);
router.post('/titulo/:tituloId/adicionar', controller.addTitle);
router.post('/aluno/:alunoCodigo/adicionar-todos', controller.addAll);
router.delete('/limpar', controller.clear);
router.delete('/:id', controller.remove);
export default router;
