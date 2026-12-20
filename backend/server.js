'use strict';
/**
 * Agile Project Monitoring and Review Management System - backend.
 * Zero runtime dependencies: Node's built-in node:http with a small
 * Express-like router implemented here, so `npm start` works with no
 * install step. Stack represented: Node.js REST API (React frontend in
 * ../frontend, MongoDB optional - see db.js).
 */
const http = require('node:http');
const { createStore, id, now } = require('./db');
const { hashPassword, verifyPassword, signToken, verifyToken, ROLES, isReviewer, publicUser } = require('./auth');
const { seed } = require('./seed');

function send(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS' });
  res.end(data);
}
function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); } });
    req.on('error', () => resolve({}));
  });
}

function createServer(store = seed(createStore())) {
  const findUserByEmail = (email) => [...store.users.values()].find((u) => u.email === String(email || '').toLowerCase());

  function authUser(req) {
    const h = req.headers.authorization || '';
    if (!h.startsWith('Bearer ')) return null;
    const payload = verifyToken(h.slice(7));
    if (!payload) return null;
    return store.users.get(payload.sub) || null;
  }

  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') return send(res, 204, {});
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname.replace(/\/$/, '') || '/';
    const method = req.method;
    const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readBody(req) : {};
    const match = (pattern) => {
      const p = pattern.split('/'), a = path.split('/');
      if (p.length !== a.length) return null;
      const params = {};
      for (let i = 0; i < p.length; i++) {
        if (p[i].startsWith(':')) params[p[i].slice(1)] = decodeURIComponent(a[i]);
        else if (p[i] !== a[i]) return null;
      }
      return params;
    };
    let m;

    try {
      // 1. Health
      if (method === 'GET' && path === '/api/health') return send(res, 200, { status: 'ok', service: 'agile-project-monitoring-system', time: now() });
      if (method === 'GET' && path === '/') return send(res, 200, { name: 'Agile Project Monitoring and Review Management System', docs: 'See README.md', health: '/api/health' });

      // 2. Auth register
      if (method === 'POST' && path === '/api/auth/register') {
        const { name, email, password, role } = body;
        if (!name || !email || !password) return send(res, 400, { error: 'name, email and password are required' });
        if (role && !ROLES.includes(role)) return send(res, 400, { error: `role must be one of ${ROLES.join(', ')}` });
        if (findUserByEmail(email)) return send(res, 409, { error: 'email already registered' });
        const user = { id: id(), name, email: String(email).toLowerCase(), role: role || 'student', passwordHash: hashPassword(password), createdAt: now() };
        store.users.set(user.id, user);
        return send(res, 201, { user: publicUser(user), token: signToken(user) });
      }
      // 3. Auth login
      if (method === 'POST' && path === '/api/auth/login') {
        const user = findUserByEmail(body.email);
        if (!user || !verifyPassword(body.password || '', user.passwordHash)) return send(res, 401, { error: 'invalid email or password' });
        return send(res, 200, { user: publicUser(user), token: signToken(user) });
      }

      // All routes below require auth
      const user = authUser(req);
      if (!user) return send(res, 401, { error: 'unauthorized - login required' });

      // 4. Auth me
      if (method === 'GET' && path === '/api/auth/me') return send(res, 200, { user: publicUser(user) });

      // 5-9. Projects CRUD
      if (method === 'POST' && path === '/api/projects') {
        if (!body.title) return send(res, 400, { error: 'title is required' });
        const project = { id: id(), title: body.title, description: body.description || '', ownerId: user.id, status: body.status || 'active', createdAt: now(), updatedAt: now() };
        store.projects.set(project.id, project);
        return send(res, 201, { project });
      }
      if (method === 'GET' && path === '/api/projects') {
        const all = [...store.projects.values()];
        const visible = isReviewer(user.role) ? all : all.filter((p) => p.ownerId === user.id);
        return send(res, 200, { projects: visible });
      }
      if ((m = match('/api/projects/:id')) && method === 'GET') {
        const project = store.projects.get(m.id);
        if (!project) return send(res, 404, { error: 'project not found' });
        if (!isReviewer(user.role) && project.ownerId !== user.id) return send(res, 403, { error: 'forbidden' });
        return send(res, 200, { project });
      }
      if ((m = match('/api/projects/:id')) && (method === 'PUT' || method === 'PATCH')) {
        const project = store.projects.get(m.id);
        if (!project) return send(res, 404, { error: 'project not found' });
        if (!isReviewer(user.role) && project.ownerId !== user.id) return send(res, 403, { error: 'forbidden - not your project' });
        Object.assign(project, { title: body.title ?? project.title, description: body.description ?? project.description, status: body.status ?? project.status, updatedAt: now() });
        return send(res, 200, { project });
      }
      if ((m = match('/api/projects/:id')) && method === 'DELETE') {
        const project = store.projects.get(m.id);
        if (!project) return send(res, 404, { error: 'project not found' });
        if (!isReviewer(user.role) && project.ownerId !== user.id) return send(res, 403, { error: 'forbidden - not your project' });
        store.projects.delete(m.id);
        return send(res, 200, { deleted: true, id: m.id });
      }

      // 10-12. Tasks
      if (method === 'POST' && path === '/api/tasks') {
        if (!body.title || !body.projectId) return send(res, 400, { error: 'title and projectId are required' });
        if (!store.projects.has(body.projectId)) return send(res, 404, { error: 'project not found' });
        const task = { id: id(), projectId: body.projectId, sprintId: body.sprintId || null, title: body.title, status: body.status || 'todo', assigneeId: body.assigneeId || user.id, createdBy: user.id, createdAt: now(), updatedAt: now() };
        store.tasks.set(task.id, task);
        return send(res, 201, { task });
      }
      if (method === 'GET' && path === '/api/tasks') {
        let tasks = [...store.tasks.values()];
        if (url.searchParams.get('projectId')) tasks = tasks.filter((t) => t.projectId === url.searchParams.get('projectId'));
        if (!isReviewer(user.role)) tasks = tasks.filter((t) => t.assigneeId === user.id || t.createdBy === user.id);
        return send(res, 200, { tasks });
      }
      if ((m = match('/api/tasks/:id')) && (method === 'PUT' || method === 'PATCH')) {
        const task = store.tasks.get(m.id);
        if (!task) return send(res, 404, { error: 'task not found' });
        if (!isReviewer(user.role) && task.assigneeId !== user.id && task.createdBy !== user.id) return send(res, 403, { error: 'forbidden - not your task' });
        if (body.status && !['todo', 'in_progress', 'review', 'done'].includes(body.status)) return send(res, 400, { error: 'invalid status' });
        Object.assign(task, { title: body.title ?? task.title, status: body.status ?? task.status, sprintId: body.sprintId ?? task.sprintId, updatedAt: now() });
        return send(res, 200, { task });
      }

      // 13-14. Sprints
      if (method === 'POST' && path === '/api/sprints') {
        if (!body.name || !body.projectId) return send(res, 400, { error: 'name and projectId are required' });
        if (!store.projects.has(body.projectId)) return send(res, 404, { error: 'project not found' });
        const sprint = { id: id(), projectId: body.projectId, name: body.name, goal: body.goal || '', status: body.status || 'planned', startDate: body.startDate || null, endDate: body.endDate || null, createdAt: now() };
        store.sprints.set(sprint.id, sprint);
        return send(res, 201, { sprint });
      }
      if (method === 'GET' && path === '/api/sprints') {
        let sprints = [...store.sprints.values()];
        if (url.searchParams.get('projectId')) sprints = sprints.filter((s) => s.projectId === url.searchParams.get('projectId'));
        return send(res, 200, { sprints });
      }

      // 15-17. Reviews (teacher/manager create; everyone can list theirs / reviewers list all)
      if (method === 'POST' && path === '/api/reviews') {
        if (!isReviewer(user.role)) return send(res, 403, { error: 'forbidden - only teacher/manager can create reviews' });
        if (!body.projectId) return send(res, 400, { error: 'projectId is required' });
        if (!store.projects.has(body.projectId)) return send(res, 404, { error: 'project not found' });
        const review = { id: id(), projectId: body.projectId, reviewerId: user.id, targetUserId: body.targetUserId || null, rating: body.rating ?? null, comment: body.comment || '', status: body.status || 'pending', createdAt: now(), updatedAt: now() };
        store.reviews.set(review.id, review);
        return send(res, 201, { review });
      }
      if (method === 'GET' && path === '/api/reviews') {
        let reviews = [...store.reviews.values()];
        if (url.searchParams.get('projectId')) reviews = reviews.filter((r) => r.projectId === url.searchParams.get('projectId'));
        if (!isReviewer(user.role)) reviews = reviews.filter((r) => r.targetUserId === user.id);
        return send(res, 200, { reviews });
      }
      if ((m = match('/api/reviews/:id')) && (method === 'PUT' || method === 'PATCH')) {
        if (!isReviewer(user.role)) return send(res, 403, { error: 'forbidden - only teacher/manager can update reviews' });
        const review = store.reviews.get(m.id);
        if (!review) return send(res, 404, { error: 'review not found' });
        Object.assign(review, { rating: body.rating ?? review.rating, comment: body.comment ?? review.comment, status: body.status ?? review.status, updatedAt: now() });
        return send(res, 200, { review });
      }

      // 18. Dashboard summary: task progress % + review status counts
      if (method === 'GET' && path === '/api/dashboard/summary') {
        let tasks = [...store.tasks.values()];
        let reviews = [...store.reviews.values()];
        let projects = [...store.projects.values()];
        if (!isReviewer(user.role)) {
          tasks = tasks.filter((t) => t.assigneeId === user.id || t.createdBy === user.id);
          reviews = reviews.filter((r) => r.targetUserId === user.id);
          projects = projects.filter((p) => p.ownerId === user.id);
        }
        const byStatus = (arr) => arr.reduce((acc, x) => { acc[x.status] = (acc[x.status] || 0) + 1; return acc; }, {});
        const done = tasks.filter((t) => t.status === 'done').length;
        return send(res, 200, {
          role: user.role,
          projects: { total: projects.length, byStatus: byStatus(projects) },
          tasks: { total: tasks.length, done, byStatus: byStatus(tasks), progressPercent: tasks.length ? Math.round((done / tasks.length) * 100) : 0 },
          reviews: { total: reviews.length, byStatus: byStatus(reviews) },
          sprints: { total: store.sprints.size },
        });
      }

      return send(res, 404, { error: 'not found' });
    } catch (err) {
      return send(res, 500, { error: 'internal error', detail: String(err && err.message) });
    }
  });
  server.store = store;
  return server;
}

if (require.main === module) {
  const port = process.env.PORT || 4000;
  createServer().listen(port, () => console.log(`Agile Project Monitoring API listening on http://localhost:${port}  (health: /api/health)`));
}
module.exports = { createServer };
