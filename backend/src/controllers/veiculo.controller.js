import * as service from '../services/veiculo.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listVeiculos(req.query)); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  try {
    const item = await service.getVeiculo(req.params.codigo);
    if (!item) return res.status(404).json({ error: 'Veículo não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createVeiculo(req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const item = await service.updateVeiculo(req.params.codigo, req.body);
    if (!item) return res.status(404).json({ error: 'Veículo não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteVeiculo(req.params.codigo);
    if (!item) return res.status(404).json({ error: 'Veículo não encontrado.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
