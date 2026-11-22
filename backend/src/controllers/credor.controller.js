import * as service from '../services/credor.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listCredores(req.query)); } catch (error) { next(error); }
}
export async function nextCode(_req, res, next) {
  try { res.json({ conta: await service.nextCredorCode() }); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  try {
    const item = await service.getCredor(req.params.conta);
    if (!item) return res.status(404).json({ error: 'Credor não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createCredor(req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const item = await service.updateCredor(req.params.conta, req.body);
    if (!item) return res.status(404).json({ error: 'Credor não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteCredor(req.params.conta);
    if (!item) return res.status(404).json({ error: 'Credor não encontrado.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
