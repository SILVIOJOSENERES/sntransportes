import test from 'node:test';
import assert from 'node:assert/strict';
import { requireStaff, requireSuperuser } from '../src/middleware/auth.middleware.js';

function responseRecorder() {
  return {
    statusCode: null,
    payload: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.payload = payload; return this; },
  };
}

test('bloqueia o gerenciamento de usuários para contas comuns', () => {
  const response = responseRecorder();
  let continued = false;

  requireStaff({ user: { isStaff: false, isSuperuser: false } }, response, () => { continued = true; });

  assert.equal(response.statusCode, 403);
  assert.equal(continued, false);
});

test('permite gerenciamento de usuários para staff e superusuários', () => {
  for (const user of [{ isStaff: true }, { isSuperuser: true }]) {
    const response = responseRecorder();
    let continued = false;

    requireStaff({ user }, response, () => { continued = true; });

    assert.equal(continued, true);
    assert.equal(response.statusCode, null);
  }
});

test('reserva alterações de contas para superusuários', () => {
  const regularResponse = responseRecorder();
  let regularContinued = false;
  requireSuperuser({ user: { isSuperuser: false } }, regularResponse, () => { regularContinued = true; });
  assert.equal(regularResponse.statusCode, 403);
  assert.equal(regularContinued, false);

  const adminResponse = responseRecorder();
  let adminContinued = false;
  requireSuperuser({ user: { isSuperuser: true } }, adminResponse, () => { adminContinued = true; });
  assert.equal(adminResponse.statusCode, null);
  assert.equal(adminContinued, true);
});