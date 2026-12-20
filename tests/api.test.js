'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../backend/server');

let server, base;
before(async () => {
  server = createServer();
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function req(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
async function login(email, password) { const r = await req('/api/auth/login', { method: 'POST', body: { email, password } }); assert.equal(r.status, 200); return r.data; }

test('health endpoint', async () => {
  const r = await req('/api/health');
  assert.equal(r.status, 200); assert.equal(r.data.status, 'ok');
});

test('unauthenticated request is 401', async () => {
  assert.equal((await req('/api/projects')).status, 401);
});

test('auth flow: register, login, me, bad password 401', async () => {
  const reg = await req('/api/auth/register', { method: 'POST', body: { name: 'Test Student', email: 'test-student@example.com', password: 'secret123', role: 'student' } });
  assert.equal(reg.status, 201); assert.ok(reg.data.token);
  const logged = await login('test-student@example.com', 'secret123');
  const me = await req('/api/auth/me', { token: logged.token });
  assert.equal(me.status, 200); assert.equal(me.data.user.email, 'test-student@example.com');
  assert.equal((await req('/api/auth/login', { method: 'POST', body: { email: 'test-student@example.com', password: 'wrong' } })).status, 401);
});

test('seed demo accounts login (student + teacher)', async () => {
  assert.equal((await login('student@demo.local', 'student123')).user.role, 'student');
  assert.equal((await login('teacher@demo.local', 'teacher123')).user.role, 'teacher');
});

test('project/task/sprint/review flow + role enforcement + dashboard progress', async () => {
  const student = await login('student@demo.local', 'student123');
  const teacher = await login('teacher@demo.local', 'teacher123');

  const proj = await req('/api/projects', { method: 'POST', token: student.token, body: { title: 'Test Project', description: 'from tests' } });
  assert.equal(proj.status, 201);
  const projectId = proj.data.project.id;

  const list = await req('/api/projects', { token: teacher.token });
  assert.ok(list.data.projects.some((p) => p.id === projectId), 'teacher sees all projects');
  assert.equal((await req(`/api/projects/${projectId}`, { token: student.token })).status, 200);
  const upd = await req(`/api/projects/${projectId}`, { method: 'PUT', token: student.token, body: { status: 'active' } });
  assert.equal(upd.status, 200);

  const sprint = await req('/api/sprints', { method: 'POST', token: student.token, body: { projectId, name: 'Sprint T1', goal: 'test' } });
  assert.equal(sprint.status, 201);
  assert.ok((await req(`/api/sprints?projectId=${projectId}`, { token: student.token })).data.sprints.length >= 1);

  // Two tasks for this student; mark one done. Dashboard is scoped to the
  // student, who also has 2 seed tasks (1 done). So after: 4 tasks, 2 done = 50%.
  const t1 = await req('/api/tasks', { method: 'POST', token: student.token, body: { projectId, sprintId: sprint.data.sprint.id, title: 'Task A' } });
  const t2 = await req('/api/tasks', { method: 'POST', token: student.token, body: { projectId, title: 'Task B' } });
  assert.equal(t1.status, 201); assert.equal(t2.status, 201);
  const done = await req(`/api/tasks/${t1.data.task.id}`, { method: 'PUT', token: student.token, body: { status: 'done' } });
  assert.equal(done.data.task.status, 'done');
  assert.ok((await req(`/api/tasks?projectId=${projectId}`, { token: student.token })).data.tasks.length >= 2);

  // Role enforcement: student cannot create review, teacher can
  const forbidden = await req('/api/reviews', { method: 'POST', token: student.token, body: { projectId, comment: 'nope', rating: 5 } });
  assert.equal(forbidden.status, 403);
  const review = await req('/api/reviews', { method: 'POST', token: teacher.token, body: { projectId, targetUserId: student.user.id, comment: 'Good work', rating: 5, status: 'completed' } });
  assert.equal(review.status, 201);
  const reviewUpd = await req(`/api/reviews/${review.data.review.id}`, { method: 'PUT', token: teacher.token, body: { status: 'completed', rating: 5 } });
  assert.equal(reviewUpd.status, 200);
  assert.ok((await req('/api/reviews', { token: teacher.token })).data.reviews.length >= 1);

  const summary = await req('/api/dashboard/summary', { token: student.token });
  assert.equal(summary.status, 200);
  assert.equal(summary.data.tasks.total, 4);
  assert.equal(summary.data.tasks.done, 2);
  assert.equal(summary.data.tasks.progressPercent, 50);
  assert.ok(summary.data.reviews.byStatus.completed >= 1);

  // Delete project (owner)
  assert.equal((await req(`/api/projects/${projectId}`, { method: 'DELETE', token: student.token })).status, 200);
  assert.equal((await req(`/api/projects/${projectId}`, { token: teacher.token })).status, 404);
});
