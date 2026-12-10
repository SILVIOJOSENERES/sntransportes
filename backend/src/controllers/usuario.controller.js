import * as service from '../services/usuario.service.js';

export async function list(_req, res, next) {
  try { res.json(await service.listUsuarios()); } catch (error) { next(error); }
}

export async function create(req, res, next) {
  try { res.status(201).json(await service.createUsuario(req.body, req.user)); } catch (error) { next(error); }
}

export async function update(req, res, next) {
  try {
    const user = await service.updateUsuario(req.params.id, req.body, req.user);
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });
    return res.json(user);
  } catch (error) { return next(error); }
}

export async function remove(req, res, next) {
  try {
    const user = await service.deleteUsuario(req.params.id, req.user);
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });
    return res.status(204).end();
  } catch (error) { return next(error); }
}