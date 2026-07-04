const { queryAll, queryOne, run, lastInsertId } = require('../config/db');

const LOG_FIELDS = 'id AS _id, habit_id, log_date, is_completed, progress_value, note, logged_at';

function findOne(filter) {
  const where = [];
  const values = [];
  if (filter.habit_id) { where.push('habit_id = ?'); values.push(filter.habit_id); }
  if (filter.log_date) { where.push('log_date = ?'); values.push(filter.log_date); }
  if (filter._id) { where.push('id = ?'); values.push(filter._id); }
  const sql = `SELECT ${LOG_FIELDS} FROM habit_logs WHERE ${where.join(' AND ')}`;
  return queryOne(sql, values);
}

function find(filter = {}, sort = {}) {
  const where = [];
  const values = [];
  if (filter.habit_id) {
    if (filter.habit_id.$in && Array.isArray(filter.habit_id.$in)) {
      where.push(`habit_id IN (${filter.habit_id.$in.map(() => '?').join(',')})`);
      values.push(...filter.habit_id.$in);
    } else if (Array.isArray(filter.habit_id)) {
      where.push(`habit_id IN (${filter.habit_id.map(() => '?').join(',')})`);
      values.push(...filter.habit_id);
    } else {
      where.push('habit_id = ?');
      values.push(filter.habit_id);
    }
  }
  if (filter.log_date) {
    const conditions = [];
    if (filter.log_date.$gte) { conditions.push('log_date >= ?'); values.push(filter.log_date.$gte); }
    if (filter.log_date.$lte) { conditions.push('log_date <= ?'); values.push(filter.log_date.$lte); }
    if (conditions.length) where.push(`(${conditions.join(' AND ')})`);
  }
  if (filter.is_completed !== undefined) { where.push('is_completed = ?'); values.push(filter.is_completed ? 1 : 0); }
  if (filter._id) { where.push('id = ?'); values.push(filter._id); }

  let orderBy = 'log_date DESC';
  if (sort.log_date) orderBy = `log_date ${sort.log_date === 1 ? 'ASC' : 'DESC'}`;

  const sql = `SELECT ${LOG_FIELDS} FROM habit_logs${where.length ? ' WHERE ' + where.join(' AND ') : ''} ORDER BY ${orderBy}`;
  return queryAll(sql, values);
}

function findById(id) {
  return queryOne(`SELECT ${LOG_FIELDS} FROM habit_logs WHERE id = ?`, [id]);
}

function create(data) {
  run(
    'INSERT INTO habit_logs (habit_id, log_date, is_completed, progress_value, note) VALUES (?, ?, ?, ?, ?)',
    [data.habit_id, data.log_date, data.is_completed !== undefined ? (data.is_completed ? 1 : 0) : 1,
     data.progress_value || null, data.note || '']
  );
  return findById(lastInsertId());
}

function update(id, fields) {
  const setClauses = [];
  const values = [];
  if (fields.is_completed !== undefined) { setClauses.push('is_completed = ?'); values.push(fields.is_completed ? 1 : 0); }
  if (fields.progress_value !== undefined) { setClauses.push('progress_value = ?'); values.push(fields.progress_value); }
  if (fields.note !== undefined) { setClauses.push('note = ?'); values.push(fields.note); }
  if (setClauses.length > 0) {
    values.push(id);
    run(`UPDATE habit_logs SET ${setClauses.join(', ')} WHERE id = ?`, values);
  }
  return findById(id);
}

function upsert(habitId, logDate, data) {
  const existing = findOne({ habit_id: habitId, log_date: logDate });
  if (existing) {
    return update(existing._id, data);
  }
  return create({ habit_id: habitId, log_date: logDate, ...data });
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
  if (filter.log_date) {
    if (filter.log_date.$gte) { where.push('log_date >= ?'); values.push(filter.log_date.$gte); }
    if (filter.log_date.$lte) { where.push('log_date <= ?'); values.push(filter.log_date.$lte); }
  }
  if (filter.is_completed !== undefined) { where.push('is_completed = ?'); values.push(filter.is_completed ? 1 : 0); }
  if (filter._id) { where.push('id = ?'); values.push(filter._id); }
  const sql = `SELECT COUNT(*) AS count FROM habit_logs${where.length ? ' WHERE ' + where.join(' AND ') : ''}`;
  return queryOne(sql, values).count;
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
  if (filter.user_id) { where.push('user_id = ?'); values.push(filter.user_id); }
  const sql = `DELETE FROM habit_logs${where.length ? ' WHERE ' + where.join(' AND ') : ''}`;
  return run(sql, values);
}

module.exports = { findOne, find, findById, create, update, upsert, countDocuments, deleteMany };
