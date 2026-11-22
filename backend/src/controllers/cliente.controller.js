import * as service from '../services/cliente.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listClientes(req.query)); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  try {
    const item = await service.getCliente(req.params.codigo);
    if (!item) return res.status(404).json({ error: 'Cliente não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createCliente(req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const item = await service.updateCliente(req.params.codigo, req.body);
    if (!item) return res.status(404).json({ error: 'Cliente não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteCliente(req.params.codigo);
    if (!item) return res.status(404).json({ error: 'Cliente não encontrado.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
