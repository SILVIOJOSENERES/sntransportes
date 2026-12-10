import { authenticateDjangoUser, changeOwnPassword } from "../services/auth.service.js";
import { AUTH_COOKIE, sessionCookieOptions } from "../middleware/auth.middleware.js";

export async function login(req, res, next) {
  try {
    const username = String(req.body?.username ?? "").trim();
    const password = String(req.body?.password ?? "");
    if (!username || !password || username.length > 150 || password.length > 1024) {
      return res.status(400).json({ error: "Informe usuário e senha." });
    }
    const result = await authenticateDjangoUser(username, password);
    if (!result) return res.status(401).json({ error: "Usuário ou senha inválidos, ou conta inativa." });
    res.cookie(AUTH_COOKIE, result.token, sessionCookieOptions());
    return res.json({ user: result.user });
  } catch (error) {
    return next(error);
  }
}

export function me(req, res) {
  return res.json({ user: req.user });
}

export async function changePassword(req, res, next) {
  try {
    return res.json(await changeOwnPassword(req.user.id, req.body));
  } catch (error) {
    return next(error);
  }
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE, sessionCookieOptions());
  return res.status(204).end();
}
