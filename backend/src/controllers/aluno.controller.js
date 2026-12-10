import * as service from '../services/aluno.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listAlunos(req.query)); } catch (error) { next(error); }
}
export async function options(_req, res, next) {
  try { res.json(await service.getAlunoFormOptions()); } catch (error) { next(error); }
}
export async function aniversariantes(req, res, next) {
  try { res.json(await service.getAlunosAniversariantes(req.query)); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  try {
    const aluno = await service.getAluno(req.params.codigo);
    if (!aluno) return res.status(404).json({ error: 'Aluno não encontrado.' });
    res.json(aluno);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createAluno(req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const aluno = await service.updateAluno(req.params.codigo, req.body);
    if (!aluno) return res.status(404).json({ error: 'Aluno não encontrado.' });
    res.json(aluno);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const aluno = await service.deleteAluno(req.params.codigo);
    if (!aluno) return res.status(404).json({ error: 'Aluno não encontrado.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
