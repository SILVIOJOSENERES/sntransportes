import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";

export const AUTH_COOKIE = "transporte_session";
const TOKEN_ISSUER = "transporte-web";
const TOKEN_AUDIENCE = "transporte-web-frontend";

export function getJwtSecret() {
  const secret = process.env.AUTH_JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    const error = new Error("AUTH_JWT_SECRET deve possuir pelo menos 32 bytes. Gere uma chave com: openssl rand -hex 32");
    error.status = 503;
    throw error;
  }
  return secret;
}

export function assertAuthConfig() {
  getJwtSecret();
  if (!process.env.FRONTEND_ORIGIN) {
    throw new Error("Configure FRONTEND_ORIGIN no arquivo backend/.env.");
  }
}

export function issueSession(user) {
  const token = jwt.sign(
    { username: user.username },
    getJwtSecret(),
    { subject: String(user.id), issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE, expiresIn: "8h", algorithm: "HS256" },
  );
  return token;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 8 * 60 * 60 * 1000,
  };
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE];
    if (!token) return res.status(401).json({ error: "Autenticação necessária." });

    let payload;
    try {
      payload = jwt.verify(token, getJwtSecret(), {
        algorithms: ["HS256"], issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE,
      });
    } catch {
      return res.status(401).json({ error: "Sessão inválida ou expirada." });
    }

    // Confere o estado da conta no Django a cada requisição protegida.
    // Assim, uma conta desativada deixa de acessar a API sem esperar o token expirar.
    const id = BigInt(payload.sub);
    const rows = await prisma.$queryRaw`
      SELECT id, username, first_name, last_name, email, is_staff, is_superuser, is_active
      FROM auth_user
      WHERE id = ${id}
      LIMIT 1
    `;
    const user = rows[0];
    if (!user || !user.is_active || user.username !== payload.username) {
      res.clearCookie(AUTH_COOKIE, sessionCookieOptions());
      return res.status(401).json({ error: "Usuário inativo ou não encontrado." });
    }

    req.user = {
      id: String(user.id),
      username: user.username,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      isStaff: user.is_staff,
      isSuperuser: user.is_superuser,
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireStaff(req, res, next) {
  if (!req.user?.isStaff && !req.user?.isSuperuser) {
    return res.status(403).json({ error: "Somente a equipe autorizada pode gerenciar usuários." });
  }
  return next();
}

export function requireSuperuser(req, res, next) {
  if (!req.user?.isSuperuser) {
    return res.status(403).json({ error: "Somente superusuários podem gerenciar contas." });
  }
  return next();
}

export function sameOriginForMutations(req, res, next) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return next();
  const origin = req.get("origin");
  if (!origin) return next(); // Clientes não-browser podem não enviar Origin; CORS e SameSite continuam ativos.
  const allowedOrigins = (process.env.FRONTEND_ORIGIN || "")
    .split(",")
    .map((allowedOrigin) => allowedOrigin.trim())
    .filter(Boolean);
  if (!allowedOrigins.includes(origin)) {
    return res.status(403).json({ error: "Origem da requisição não autorizada." });
  }
  return next();
}
