import * as service from '../services/estoque.service.js';

export async function dashboard(req, res, next) {
  try { res.json(await service.getEstoqueDashboard(req.query.q)); } catch (error) { next(error); }
}
export async function movements(req, res, next) {
  try { res.json(await service.listEstoqueMovimentos(req.query)); } catch (error) { next(error); }
}
export async function options(_req, res, next) {
  try { res.json({ produtos: await service.getEstoqueOptions(), data: service.defaultEstoqueMovementDate() }); } catch (error) { next(error); }
}
export async function createMovement(req, res, next) {
  try { res.status(201).json(await service.createEstoqueMovimento(req.body)); } catch (error) { next(error); }
}
export async function getConfig(req, res, next) {
  try {
    const result = await service.getEstoqueConfig(req.params.codigo);
    if (!result) return res.status(404).json({ error: 'Produto não encontrado.' });
    return res.json(result);
  } catch (error) { next(error); }
}
export async function saveConfig(req, res, next) {
  try { res.json(await service.saveEstoqueConfig(req.params.codigo, req.body)); } catch (error) { next(error); }
}
