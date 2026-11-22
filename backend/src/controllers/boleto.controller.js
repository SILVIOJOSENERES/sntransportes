import * as service from '../services/boleto.service.js';

export async function list(req, res, next) {
  try { res.json(await service.listBoletos(req.query)); } catch (error) { next(error); }
}
export async function addTitle(req, res, next) {
  try { res.status(201).json(await service.addBoletoTitle(req.params.tituloId)); } catch (error) { next(error); }
}
export async function addAll(req, res, next) {
  try { res.status(201).json(await service.addAllBoletoTitles(req.params.alunoCodigo)); } catch (error) { next(error); }
}
export async function remove(req, res, next) {
  try { res.json(await service.removeBoleto(req.params.id)); } catch (error) { next(error); }
}
export async function clear(req, res, next) {
  try { res.json(await service.clearBoletoQueue()); } catch (error) { next(error); }
}
export async function printQueue(_req, res, next) {
  try { res.json(await service.getBoletoPrintQueue()); } catch (error) { next(error); }
}
export async function searchTitle(req, res, next) {
  try { res.json(await service.searchBoletoTitle(req.query)); } catch (error) { next(error); }
}
export async function confirmPayment(req, res, next) {
  try { res.json(await service.confirmBoletoPayment(req.params.id)); } catch (error) { next(error); }
}
