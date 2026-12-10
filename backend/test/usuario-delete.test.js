import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertCanDeleteLastSuperuser,
  assertCanDeleteUser,
  assertCanDemoteLastSuperuser,
} from '../src/services/usuario.service.js';

test('impede excluir o último usuário do sistema', () => {
  assert.throws(() => assertCanDeleteUser(1), (error) => error.status === 409);
});

test('permite excluir quando há outro usuário cadastrado', () => {
  assert.doesNotThrow(() => assertCanDeleteUser(2));
});

test('impede excluir o último superusuário ativo', () => {
  assert.throws(
    () => assertCanDeleteLastSuperuser({ isSuperuser: true, isActive: true }, 1),
    (error) => error.status === 409,
  );
  assert.doesNotThrow(() => assertCanDeleteLastSuperuser({ isSuperuser: true, isActive: true }, 2));
});

test('impede rebaixar ou desativar o último superusuário ativo', () => {
  const current = { isSuperuser: true, isActive: true };
  assert.throws(
    () => assertCanDemoteLastSuperuser(current, { isSuperuser: false, isActive: true }, 1),
    (error) => error.status === 409,
  );
  assert.doesNotThrow(() => assertCanDemoteLastSuperuser(current, { isSuperuser: true, isActive: true }, 1));
});