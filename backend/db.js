'use strict';
/**
 * Data layer abstraction.
 *
 * Default: in-memory store (zero setup, zero dependencies) so the project
 * runs anywhere with `npm start`.
 *
 * Optional MongoDB: if MONGODB_URI is set, a production deployment would
 * plug a Mongo adapter in here implementing the same collection interface
 * (users / projects / tasks / sprints / reviews as Maps/arrays). This
 * rebuilt version does NOT bundle a Mongo driver, so Mongo is not wired
 * by default - the in-memory store is used and a warning is logged.
 * The interface below is intentionally small so swapping in Mongoose /
 * the native mongodb driver later does not touch route code.
 */
const crypto = require('node:crypto');

function createStore() {
  if (process.env.MONGODB_URI) {
    console.warn('[db] MONGODB_URI is set, but no Mongo driver is bundled in this zero-dependency build; using in-memory store. See backend/db.js to add an adapter.');
  }
  return {
    users: new Map(),      // id -> user
    projects: new Map(),   // id -> project
    tasks: new Map(),      // id -> task
    sprints: new Map(),    // id -> sprint
    reviews: new Map(),    // id -> review
  };
}

const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();

module.exports = { createStore, id, now };
