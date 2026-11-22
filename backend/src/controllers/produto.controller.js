import * as service from '../services/produto.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listProdutos(req.query)); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  try {
    const item = await service.getProduto(req.params.codigo);
    if (!item) return res.status(404).json({ error: 'Cadastro não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function create(req, res, next) {
  try { res.status(201).json(await service.createProduto(req.body)); } catch (error) { next(error); }
}
export async function update(req, res, next) {
  try {
    const item = await service.updateProduto(req.params.codigo, req.body);
    if (!item) return res.status(404).json({ error: 'Cadastro não encontrado.' });
    res.json(item);
  } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try {
    const item = await service.deleteProduto(req.params.codigo);
    if (!item) return res.status(404).json({ error: 'Cadastro não encontrado.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
