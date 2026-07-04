const { queryAll, queryOne, run, lastInsertId } = require('../config/db');

const REMINDER_FIELDS = 'id AS _id, habit_id, reminder_time, is_active, days_active, created_at';

function parseReminder(row) {
  if (!row) return null;
  if (typeof row.days_active === 'string') {
    try { row.days_active = JSON.parse(row.days_active); } catch (e) { row.days_active = []; }
  }
  return row;
}

function find(filter = {}) {
  const where = [];
  const values = [];
  if (filter.habit_id) {
    if (Array.isArray(filter.habit_id.$in)) {
      where.push(`habit_id IN (${filter.habit_id.$in.map(() => '?').join(',')})`);
      values.push(...filter.habit_id.$in);
    } else {
      where.push('habit_id = ?');
      values.push(filter.habit_id);
    }
  }
  if (filter._id) { where.push('id = ?'); values.push(filter._id); }

  const sql = `SELECT ${REMINDER_FIELDS} FROM reminders${where.length ? ' WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC`;
  return queryAll(sql, values).map(parseReminder);
}

function findOne(filter) {
  const results = find(filter);
  return results.length > 0 ? results[0] : null;
}

function create(data) {
  const days = JSON.stringify(data.days_active || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  run(
    'INSERT INTO reminders (habit_id, reminder_time, is_active, days_active) VALUES (?, ?, ?, ?)',
    [data.habit_id, data.reminder_time, data.is_active !== undefined ? (data.is_active ? 1 : 0) : 1, days]
  );
  return findById(lastInsertId());
}

function findById(id) {
  return parseReminder(queryOne(`SELECT ${REMINDER_FIELDS} FROM reminders WHERE id = ?`, [id]));
}

function findOneAndUpdate(filter, updateData, options = {}) {
  const existing = findOne(filter);
  if (!existing && options.upsert) {
    return create({ ...filter, ...updateData });
  }
  if (!existing) return null;

  const setClauses = [];
  const values = [];
  if (updateData.reminder_time !== undefined) { setClauses.push('reminder_time = ?'); values.push(updateData.reminder_time); }
  if (updateData.days_active !== undefined) { setClauses.push('days_active = ?'); values.push(JSON.stringify(updateData.days_active)); }
  if (updateData.is_active !== undefined) { setClauses.push('is_active = ?'); values.push(updateData.is_active ? 1 : 0); }
  if (setClauses.length > 0) {
    values.push(existing._id);
    run(`UPDATE reminders SET ${setClauses.join(', ')} WHERE id = ?`, values);
  }
  return options.new ? findById(existing._id) : existing;
}

function deleteMany(filter = {}) {
  const where = [];
  const values = [];
  if (filter.habit_id) {
    if (Array.isArray(filter.habit_id.$in)) {
      where.push(`habit_id IN (${filter.habit_id.$in.map(() => '?').join(',')})`);
      values.push(...filter.habit_id.$in);
    } else {
      where.push('habit_id = ?');
      values.push(filter.habit_id);
    }
  }
  const sql = `DELETE FROM reminders${where.length ? ' WHERE ' + where.join(' AND ') : ''}`;
  return run(sql, values);
}

function countDocuments(filter = {}) {
  const where = [];
  const values = [];
  if (filter.habit_id) {
    if (Array.isArray(filter.habit_id.$in)) {
      where.push(`habit_id IN (${filter.habit_id.$in.map(() => '?').join(',')})`);
      values.push(...filter.habit_id.$in);
    } else {
      where.push('habit_id = ?');
      values.push(filter.habit_id);
    }
  }
  if (filter.user_id) { where.push('user_id = ?'); values.push(filter.user_id); }
  const sql = `SELECT COUNT(*) AS count FROM reminders${where.length ? ' WHERE ' + where.join(' AND ') : ''}`;
  return queryOne(sql, values).count;
}

module.exports = { find, findOne, create, findById, findOneAndUpdate, deleteMany, countDocuments };
