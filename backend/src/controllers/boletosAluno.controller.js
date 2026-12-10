import * as service from '../services/boletosAluno.service.js';

export async function listAlunos(req, res, next) {
  try { res.json(await service.listAlunos(req.query)); } catch (error) { next(error); }
}
export async function listTitles(req, res, next) {
  try { res.json(await service.listTitles(req.params.aluno)); } catch (error) { next(error); }
}
export async function generate(req, res, next) {
  try { res.status(201).json(await service.generateTitles(req.body)); } catch (error) { next(error); }
}
export async function payment(req, res, next) {
  try {
    const item = await service.recordPayment(req.params.id, req.body);
    if (!item) return res.status(404).json({ error: 'Título do aluno não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteTitle(req.params.id);
    if (!item) return res.status(404).json({ error: 'Título do aluno não encontrado.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
export async function report(req, res, next) {
  try { res.json(await service.getReport(req.params.aluno, req.query)); } catch (error) { next(error); }
}
export async function reportAll(req, res, next) {
  try { res.json(await service.getAllTitlesReport(req.query)); } catch (error) { next(error); }
}