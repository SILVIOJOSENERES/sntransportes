import * as service from '../services/servico.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listServicos(req.query)); } catch (error) { next(error); }
}
export function defaults(_req, res) {
  res.json({ datadoservico: service.defaultServicoDate(), concluido: 'N' });
}
export async function options(_req, res, next) {
  try { res.json(await service.getServicoOptions()); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  try {
    const item = await service.getServico(req.params.id);
    if (!item) return res.status(404).json({ error: 'Serviço não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createServico(req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const item = await service.updateServico(req.params.id, req.body);
    if (!item) return res.status(404).json({ error: 'Serviço não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteServico(req.params.id);
    if (!item) return res.status(404).json({ error: 'Serviço não encontrado.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
