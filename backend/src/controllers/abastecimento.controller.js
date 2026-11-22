import * as service from '../services/abastecimento.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listAbastecimentos(req.query)); } catch (error) { next(error); }
}
export async function options(req, res, next) {
  try { res.json(await service.getAbastecimentoOptions(req.query.veiculo ?? '')); } catch (error) { next(error); }
}
export async function defaults(_req, res) {
  res.json({ data: service.defaultAbastecimentoDate() });
}
export async function get(req, res, next) {
  try {
    const item = await service.getAbastecimento(req.params.id);
    if (!item) return res.status(404).json({ error: 'Abastecimento não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createAbastecimento(req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const item = await service.updateAbastecimento(req.params.id, req.body);
    if (!item) return res.status(404).json({ error: 'Abastecimento não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteAbastecimento(req.params.id);
    if (!item) return res.status(404).json({ error: 'Abastecimento não encontrado.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
