import { prisma } from '../config/prisma.js';
import { hashDjangoPassword } from './django-password.js';

const MAX_ID = 2147483647;
const USER_ADMIN_LOCK = 'transporte.auth_user.admin';
const PROFILES = {
  usuario: { isStaff: false, isSuperuser: false },
  equipe: { isStaff: true, isSuperuser: false },
  superusuario: { isStaff: true, isSuperuser: true },
};

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseId(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) throw httpError('Identificador de usuário inválido.');
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id < 1 || id > MAX_ID) throw httpError('Identificador de usuário inválido.');
  return id;
}

function profileFor(user) {
  if (user.isSuperuser) return 'superusuario';
  if (user.isStaff) return 'equipe';
  return 'usuario';
}

function normalizeUser(body = {}, current = null) {
  const username = String(body.username ?? current?.username ?? '').trim();
  const firstName = String(body.firstName ?? current?.firstName ?? '').trim();
  const lastName = String(body.lastName ?? current?.lastName ?? '').trim();
  const email = String(body.email ?? current?.email ?? '').trim();
  const isActive = body.isActive === undefined ? Boolean(current?.isActive ?? true) : body.isActive;
  const profile = String(body.profile ?? (current ? profileFor(current) : 'usuario'));

  if (!username || username.length > 150 || /[\s\x00-\x1f\x7f]/u.test(username)) {
    throw httpError('Informe um nome de usuário válido, sem espaços e com até 150 caracteres.');
  }
  if (firstName.length > 150 || lastName.length > 150) throw httpError('Nome e sobrenome devem ter até 150 caracteres.');
  if (email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw httpError('Informe um e-mail válido com até 254 caracteres.');
  }
  if (typeof isActive !== 'boolean') throw httpError('Selecione se a conta está ativa.');
  if (!Object.hasOwn(PROFILES, profile)) throw httpError('Selecione um perfil de usuário válido.');

  return { username, firstName, lastName, email, isActive, profile, ...PROFILES[profile] };
}

function publicUser(user) {
  return {
    id: String(user.id),
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    isActive: Boolean(user.isActive),
    isStaff: Boolean(user.isStaff),
    isSuperuser: Boolean(user.isSuperuser),
    profile: profileFor(user),
  };
}

async function ensureUsernameAvailable(username, exceptId = null, database = prisma) {
  const rows = await database.$queryRaw`
    SELECT id FROM auth_user WHERE username = ${username} LIMIT 1
  `;
  if (rows[0] && Number(rows[0].id) !== exceptId) {
    throw httpError('Já existe um usuário com este nome de usuário.', 409);
  }
}

function duplicateUsername(error) {
  return error?.code === 'P2010' && /1062|duplicate entry/i.test(error.message ?? '');
}

export function assertCanDeleteUser(totalUsers) {
  if (Number(totalUsers) <= 1) throw httpError('Não é possível excluir o último usuário do sistema.', 409);
}

export function assertCanDeleteLastSuperuser(user, activeSuperusers) {
  if (user.isSuperuser && user.isActive && Number(activeSuperusers) <= 1) {
    throw httpError('Não é possível excluir o último superusuário ativo.', 409);
  }
}

export function assertCanDemoteLastSuperuser(current, updated, activeSuperusers) {
  const isLosingHighestProfile = !updated.isSuperuser || !updated.isActive;
  if (current.isSuperuser && current.isActive && isLosingHighestProfile && Number(activeSuperusers) <= 1) {
    throw httpError('Não é possível rebaixar ou desativar o último superusuário ativo.', 409);
  }
}

async function acquireAdminLock(tx) {
  const result = await tx.$queryRaw`SELECT GET_LOCK(${USER_ADMIN_LOCK}, 10) AS acquired`;
  if (Number(result[0]?.acquired) !== 1) {
    throw httpError('Não foi possível bloquear o gerenciamento de usuários. Tente novamente.', 409);
  }
}

async function releaseAdminLock(tx) {
  await tx.$queryRaw`SELECT RELEASE_LOCK(${USER_ADMIN_LOCK}) AS released`;
}

export async function listUsuarios() {
  const users = await prisma.$queryRaw`
    SELECT id, username, first_name AS firstName, last_name AS lastName, email,
      is_active AS isActive, is_staff AS isStaff, is_superuser AS isSuperuser
    FROM auth_user
    ORDER BY username ASC
  `;
  return users.map(publicUser);
}

export async function createUsuario(body = {}, actor) {
  const user = normalizeUser(body);
  if (user.profile !== 'usuario' && !actor?.isSuperuser) {
    throw httpError('Somente um superusuário pode conceder este perfil.', 403);
  }
  const password = String(body.password ?? '');
  if (password.length < 8 || password.length > 1024) {
    throw httpError('A senha deve ter entre 8 e 1024 caracteres.');
  }
  await ensureUsernameAvailable(user.username);
  const encodedPassword = await hashDjangoPassword(password);

  try {
    await prisma.$executeRaw`
      INSERT INTO auth_user
        (password, last_login, is_superuser, username, first_name, last_name, email, is_staff, is_active, date_joined)
      VALUES
        (${encodedPassword}, NULL, ${user.isSuperuser}, ${user.username}, ${user.firstName}, ${user.lastName}, ${user.email}, ${user.isStaff}, ${user.isActive}, UTC_TIMESTAMP(6))
    `;
  } catch (error) {
    if (duplicateUsername(error)) throw httpError('Já existe um usuário com este nome de usuário.', 409);
    throw error;
  }

  const rows = await prisma.$queryRaw`
    SELECT id, username, first_name AS firstName, last_name AS lastName, email,
      is_active AS isActive, is_staff AS isStaff, is_superuser AS isSuperuser
    FROM auth_user WHERE username = ${user.username} LIMIT 1
  `;
  return publicUser(rows[0]);
}

export async function updateUsuario(idValue, body = {}, actor) {
  const id = parseId(idValue);
  const password = String(body.password ?? '');
  if (password && (password.length < 8 || password.length > 1024)) {
    throw httpError('A nova senha deve ter entre 8 e 1024 caracteres.');
  }
  const encodedPassword = password ? await hashDjangoPassword(password) : null;

  return prisma.$transaction(async (tx) => {
    await acquireAdminLock(tx);
    try {
      const rows = await tx.$queryRaw`
        SELECT id, username, first_name AS firstName, last_name AS lastName, email,
          is_active AS isActive, is_staff AS isStaff, is_superuser AS isSuperuser
        FROM auth_user WHERE id = ${id} LIMIT 1 FOR UPDATE
      `;
      const current = rows[0];
      if (!current) return null;
      if ((current.isSuperuser || current.isStaff) && !actor?.isSuperuser) {
        throw httpError('Somente um superusuário pode alterar esta conta.', 403);
      }

      const user = normalizeUser(body, current);
      if (user.profile !== profileFor(current) && !actor?.isSuperuser) {
        throw httpError('Somente um superusuário pode alterar perfis de usuário.', 403);
      }
      if (String(actor?.id) === String(id) && user.profile !== profileFor(current)) {
        throw httpError('Não é possível alterar o próprio perfil.', 409);
      }
      if (String(actor?.id) === String(id) && user.username !== current.username) {
        throw httpError('Não é possível alterar o próprio nome de usuário.', 409);
      }
      if (!user.isActive && String(actor?.id) === String(id)) {
        throw httpError('Não é possível desativar a própria conta.', 409);
      }
      if (current.isSuperuser && current.isActive && (!user.isSuperuser || !user.isActive)) {
        const admins = await tx.$queryRaw`SELECT COUNT(*) AS total FROM auth_user WHERE is_superuser = 1 AND is_active = 1`;
        assertCanDemoteLastSuperuser(current, user, admins[0]?.total ?? 0);
      }

      await ensureUsernameAvailable(user.username, id, tx);
      try {
        await tx.$executeRaw`
          UPDATE auth_user
          SET username = ${user.username}, first_name = ${user.firstName}, last_name = ${user.lastName},
            email = ${user.email}, is_active = ${user.isActive}, is_staff = ${user.isStaff},
            is_superuser = ${user.isSuperuser}, password = COALESCE(${encodedPassword}, password)
          WHERE id = ${id}
        `;
      } catch (error) {
        if (duplicateUsername(error)) throw httpError('Já existe um usuário com este nome de usuário.', 409);
        throw error;
      }

      return publicUser({ ...current, ...user, id });
    } finally {
      await releaseAdminLock(tx);
    }
  });
}

export async function deleteUsuario(idValue, actor) {
  const id = parseId(idValue);
  return prisma.$transaction(async (tx) => {
    await acquireAdminLock(tx);
    try {
      const rows = await tx.$queryRaw`
        SELECT id, username, first_name AS firstName, last_name AS lastName, email,
          is_active AS isActive, is_staff AS isStaff, is_superuser AS isSuperuser
        FROM auth_user WHERE id = ${id} LIMIT 1
      `;
      const user = rows[0];
      if (!user) return null;
      if (String(actor?.id) === String(id)) throw httpError('Não é possível excluir a própria conta.', 409);
      if ((user.isStaff || user.isSuperuser) && !actor?.isSuperuser) {
        throw httpError('Somente um superusuário pode excluir contas privilegiadas.', 403);
      }

      const countRows = await tx.$queryRaw`SELECT COUNT(*) AS total FROM auth_user`;
      assertCanDeleteUser(countRows[0]?.total ?? 0);
      if (user.isSuperuser && user.isActive) {
        const admins = await tx.$queryRaw`SELECT COUNT(*) AS total FROM auth_user WHERE is_superuser = 1 AND is_active = 1`;
        assertCanDeleteLastSuperuser(user, admins[0]?.total ?? 0);
      }

      await tx.$executeRaw`DELETE FROM auth_user WHERE id = ${id}`;
      return publicUser(user);
    } finally {
      await releaseAdminLock(tx);
    }
  });
}