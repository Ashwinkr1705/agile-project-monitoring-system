'use strict';
/** SAMPLE / DEMO seed data only - not real users or real project data. */
const { hashPassword } = require('./auth');
const { id, now } = require('./db');

function seed(store) {
  if (store.users.size > 0) return store;
  const student = { id: id(), name: 'Demo Student', email: 'student@demo.local', role: 'student', passwordHash: hashPassword('student123'), createdAt: now() };
  const teacher = { id: id(), name: 'Demo Teacher', email: 'teacher@demo.local', role: 'teacher', passwordHash: hashPassword('teacher123'), createdAt: now() };
  const employee = { id: id(), name: 'Demo Employee', email: 'employee@demo.local', role: 'employee', passwordHash: hashPassword('employee123'), createdAt: now() };
  const manager = { id: id(), name: 'Demo Manager', email: 'manager@demo.local', role: 'manager', passwordHash: hashPassword('manager123'), createdAt: now() };
  [student, teacher, employee, manager].forEach((u) => store.users.set(u.id, u));

  const project = { id: id(), title: 'Sample: Campus Sprint Board', description: 'Sample demo project (seed data).', ownerId: student.id, status: 'active', createdAt: now(), updatedAt: now() };
  store.projects.set(project.id, project);

  const sprint = { id: id(), projectId: project.id, name: 'Sprint 1 (sample)', goal: 'Ship the task board', status: 'active', createdAt: now() };
  store.sprints.set(sprint.id, sprint);

  const t1 = { id: id(), projectId: project.id, sprintId: sprint.id, title: 'Design dashboard wireframe (sample)', status: 'done', assigneeId: student.id, createdBy: student.id, createdAt: now(), updatedAt: now() };
  const t2 = { id: id(), projectId: project.id, sprintId: sprint.id, title: 'Build review form (sample)', status: 'in_progress', assigneeId: student.id, createdBy: student.id, createdAt: now(), updatedAt: now() };
  [t1, t2].forEach((t) => store.tasks.set(t.id, t));

  const review = { id: id(), projectId: project.id, reviewerId: teacher.id, targetUserId: student.id, rating: 4, comment: 'Sample review: good progress, keep updating task status.', status: 'completed', createdAt: now(), updatedAt: now() };
  store.reviews.set(review.id, review);
  return store;
}
module.exports = { seed };
