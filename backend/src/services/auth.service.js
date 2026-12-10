import { prisma } from "../config/prisma.js";
import { issueSession } from "../middleware/auth.middleware.js";
import { hashDjangoPassword, verifyDjangoPassword } from "./django-password.js";

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function authenticateDjangoUser(username, password) {
  const rows = await prisma.$queryRaw`
    SELECT id, username, password, first_name, last_name, email, is_staff, is_superuser, is_active
    FROM auth_user
    WHERE username = ${username}
    LIMIT 1
  `;
  const user = rows[0];
  if (!user || !user.is_active) return null;
  const valid = await verifyDjangoPassword(password, user.password);
  if (!valid) return null;

  const publicUser = {
    id: String(user.id),
    username: user.username,
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    isStaff: user.is_staff,
    isSuperuser: user.is_superuser,
  };
  return { user: publicUser, token: issueSession(publicUser) };
}

export async function changeOwnPassword(idValue, body = {}) {
  const rawId = String(idValue ?? '').trim();
  if (!/^\d+$/.test(rawId)) throw httpError('Identificador de usuário inválido.', 401);
  const id = BigInt(rawId);
  if (id < 1n || id > 2147483647n) throw httpError('Identificador de usuário inválido.', 401);

  const currentPassword = String(body.currentPassword ?? '');
  const newPassword = String(body.newPassword ?? '');
  const confirmPassword = String(body.confirmPassword ?? '');
  if (!currentPassword || currentPassword.length > 1024) throw httpError('Informe a senha atual.');
  if (newPassword.length < 8 || newPassword.length > 1024) {
    throw httpError('A nova senha deve ter entre 8 e 1024 caracteres.');
  }
  if (newPassword !== confirmPassword) throw httpError('A confirmação da nova senha não confere.');

  const rows = await prisma.$queryRaw`
    SELECT password FROM auth_user WHERE id = ${id} AND is_active = 1 LIMIT 1
  `;
  const user = rows[0];
  if (!user) throw httpError('Usuário não encontrado ou inativo.', 401);
  if (!await verifyDjangoPassword(currentPassword, user.password)) {
    throw httpError('A senha atual está incorreta.', 400);
  }

  const encodedPassword = await hashDjangoPassword(newPassword);
  await prisma.$executeRaw`UPDATE auth_user SET password = ${encodedPassword} WHERE id = ${id}`;
  return { message: 'Senha alterada com sucesso.' };
}
