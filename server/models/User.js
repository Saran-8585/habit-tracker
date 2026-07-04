const { queryOne, run, lastInsertId } = require('../config/db');

const USER_FIELDS = 'id AS _id, name, email, password, has_onboarded, week_starts_on, theme_preference, default_reminder_time, created_at, updated_at';

function findById(id) {
  return queryOne(`SELECT ${USER_FIELDS} FROM users WHERE id = ?`, [id]);
}

function findOne(filter) {
  if (filter.email) {
    return queryOne(`SELECT ${USER_FIELDS} FROM users WHERE email = ?`, [filter.email]);
  }
  if (filter._id) {
    return findById(filter._id);
  }
  return null;
}

function create({ name, email, password, ...extra }) {
  run(
    'INSERT INTO users (name, email, password, has_onboarded, week_starts_on, theme_preference, default_reminder_time) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [name, email, password, extra.has_onboarded || 0, extra.week_starts_on || 'Monday', extra.theme_preference || 'light', extra.default_reminder_time || '09:00']
  );
  return findById(lastInsertId());
}

function update(id, fields) {
  const allowed = ['name', 'email', 'has_onboarded', 'week_starts_on', 'theme_preference', 'default_reminder_time'];
  const setClauses = [];
  const values = [];
  for (const key of allowed) {
    if (fields[key] !== undefined) {
      setClauses.push(`${key} = ?`);
      values.push(fields[key]);
    }
  }
  if (setClauses.length > 0) {
    values.push(id);
    run(`UPDATE users SET ${setClauses.join(', ')}, updated_at = datetime('now') WHERE id = ?`, values);
  }
  return findById(id);
}

function updatePassword(id, password) {
  run("UPDATE users SET password = ?, updated_at = datetime('now') WHERE id = ?", [password, id]);
  return findById(id);
}

function countDocuments(filter = {}) {
  const where = [];
  const values = [];
  if (filter._id) { where.push('id = ?'); values.push(filter._id); }
  const sql = `SELECT COUNT(*) AS count FROM users${where.length ? ' WHERE ' + where.join(' AND ') : ''}`;
  return queryOne(sql, values).count;
}

function deleteMany() {
  return run('DELETE FROM users', []);
}

module.exports = { findById, findOne, create, update, updatePassword, countDocuments, deleteMany };
