import test from 'node:test';
import assert from 'node:assert/strict';
import { changeOwnPassword } from '../src/services/auth.service.js';

test('rejeita nova senha cuja confirmação não confere antes do acesso ao banco', async () => {
  await assert.rejects(
    changeOwnPassword('1', {
      currentPassword: 'senha-atual',
      newPassword: 'NovaSenha-2026!',
      confirmPassword: 'OutraSenha-2026!',
    }),
    (error) => error.status === 400 && /confirmação/.test(error.message),
  );
});

test('rejeita nova senha abaixo do mínimo antes do acesso ao banco', async () => {
  await assert.rejects(
    changeOwnPassword('1', {
      currentPassword: 'senha-atual',
      newPassword: '1234567',
      confirmPassword: '1234567',
    }),
    (error) => error.status === 400 && /8 e 1024/.test(error.message),
  );
});