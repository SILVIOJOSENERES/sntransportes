import * as service from '../services/empresa.service.js';

export async function get(_req, res, next) {
  try { res.json(await service.getEmpresa()); } catch (error) { next(error); }
}

export async function save(req, res, next) {
  try { res.json(await service.saveEmpresa(req.body)); } catch (error) { next(error); }
}
