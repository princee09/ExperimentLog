import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../src/models/User.js';
import Experiment from '../src/models/Experiment.js';
import { register, login } from '../src/controllers/authController.js';
import { createExperiment, updateExperiment, deleteExperiment } from '../src/controllers/experimentController.js';
import authMiddleware, { requireRole } from '../src/middleware/authMiddleware.js';

process.env.JWT_SECRET = 'isolated-test-secret-that-is-never-used-outside-this-process';
process.env.JWT_EXPIRY = '1h';
process.env.BCRYPT_SALT = '4';

function responseRecorder() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return body; },
  };
}

test('registration hashes the password, normalizes email, and ignores a requested admin role', async (t) => {
  let created;
  t.mock.method(User, 'exists', async () => false);
  t.mock.method(User, 'create', async (document) => {
    created = document;
    return { ...document, _id: { toString: () => 'researcher-1' }, createdAt: new Date('2026-01-01T00:00:00Z') };
  });
  const res = responseRecorder();
  await register({ body: { name: 'Researcher One', email: '  USER@EXAMPLE.COM ', password: 'test-password-123', role: 'admin' } }, res);

  assert.equal(res.statusCode, 201);
  assert.equal(created.email, 'user@example.com');
  assert.equal(created.role, 'researcher');
  assert.equal(await bcrypt.compare('test-password-123', created.passwordHash), true);
  assert.equal('passwordHash' in res.body.data.user, false);
  assert.equal(jwt.verify(res.body.data.token, process.env.JWT_SECRET).id, 'researcher-1');
});

test('registration rejects a short password before accessing MongoDB', async () => {
  await assert.rejects(
    register({ body: { name: 'A Researcher', email: 'researcher@example.com', password: 'short' } }, responseRecorder()),
    (error) => error.statusCode === 400 && /8 characters/.test(error.message),
  );
});

test('duplicate registration returns conflict and invalid login returns the same credential error', async (t) => {
  t.mock.method(User, 'exists', async () => true);
  await assert.rejects(
    register({ body: { name: 'Researcher', email: 'taken@example.com', password: 'long-password-123' } }, responseRecorder()),
    (error) => error.statusCode === 409,
  );

  t.mock.method(User, 'findOne', () => ({ select: async () => null }));
  await assert.rejects(
    login({ body: { email: 'unknown@example.com', password: 'wrong-password' } }, responseRecorder()),
    (error) => error.statusCode === 401 && /incorrect/.test(error.message),
  );
});

test('authentication rejects a missing token and uses the database role for a valid token', async (t) => {
  const missingResponse = responseRecorder();
  await authMiddleware({ headers: {} }, missingResponse, () => assert.fail('next should not run'));
  assert.equal(missingResponse.statusCode, 401);

  t.mock.method(User, 'findById', async () => ({ _id: { toString: () => 'researcher-1' }, role: 'researcher' }));
  const token = jwt.sign({ id: 'researcher-1', role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const req = { headers: { authorization: `Bearer ${token}` } };
  let reachedNext = false;
  await authMiddleware(req, responseRecorder(), () => { reachedNext = true; });
  assert.equal(reachedNext, true);
  assert.deepEqual(req.user, { id: 'researcher-1', role: 'researcher' });
});

test('role middleware rejects anonymous and disallowed users', () => {
  const anonymousResponse = responseRecorder();
  requireRole('admin')({}, anonymousResponse, () => assert.fail('next should not run'));
  assert.equal(anonymousResponse.statusCode, 401);

  const researcherResponse = responseRecorder();
  requireRole('admin')({ user: { id: 'r1', role: 'researcher' } }, researcherResponse, () => assert.fail('next should not run'));
  assert.equal(researcherResponse.statusCode, 403);
});

test('experiment creation validates metrics and only assigns the authenticated owner', async (t) => {
  let created;
  t.mock.method(Experiment, 'create', async (document) => { created = document; return { ...document, _id: 'experiment-1' }; });
  const res = responseRecorder();
  await createExperiment({
    user: { id: 'researcher-1', role: 'researcher' },
    body: { title: 'Baseline', algorithm: 'SVM', dataset: 'Iris', accuracy: '', userId: 'other-user', role: 'admin' },
  }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(created.userId, 'researcher-1');
  assert.equal(created.accuracy, null);
  assert.equal('role' in created, false);

  await assert.rejects(
    createExperiment({ user: { id: 'researcher-1' }, body: { title: 'Bad metric', algorithm: 'SVM', dataset: 'Iris', accuracy: 101 } }, responseRecorder()),
    (error) => error.statusCode === 400 && /between 0 and 100/.test(error.message),
  );
});

test('researchers cannot update another user experiment', async (t) => {
  const document = { userId: 'owner-1', save: async () => assert.fail('save should not run') };
  t.mock.method(Experiment, 'findById', async () => document);
  await assert.rejects(
    updateExperiment({ params: { id: 'experiment-1' }, user: { id: 'researcher-2', role: 'researcher' }, body: { title: 'Changed' } }, responseRecorder()),
    (error) => error.statusCode === 403,
  );
});

test('admins may delete another researcher experiment', async (t) => {
  let deleted = false;
  const document = { userId: 'researcher-1', deleteOne: async () => { deleted = true; } };
  t.mock.method(Experiment, 'findById', async () => document);
  const res = responseRecorder();
  await deleteExperiment({ params: { id: 'experiment-1' }, user: { id: 'admin-1', role: 'admin' } }, res);
  assert.equal(deleted, true);
  assert.equal(res.statusCode, 200);
});
