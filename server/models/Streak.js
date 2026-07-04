const { queryAll, queryOne, run, lastInsertId } = require('../config/db');

const STREAK_FIELDS = 'id AS _id, habit_id, start_date, end_date, length, is_current';

function findOne(filter = {}, sort = {}) {
  const where = [];
  const values = [];
  if (filter.habit_id) {
    if (filter.habit_id.$in && Array.isArray(filter.habit_id.$in)) {
      where.push(`habit_id IN (${filter.habit_id.$in.map(() => '?').join(',')})`);
      values.push(...filter.habit_id.$in);
    } else {
      where.push('habit_id = ?');
      values.push(filter.habit_id);
    }
  }
  if (filter.is_current !== undefined) { where.push('is_current = ?'); values.push(filter.is_current ? 1 : 0); }
  if (filter._id) { where.push('id = ?'); values.push(filter._id); }

  let orderBy = '';
  if (sort.length) orderBy = `ORDER BY length ${sort.length === -1 ? 'DESC' : 'ASC'}`;

  const sql = `SELECT ${STREAK_FIELDS} FROM streaks${where.length ? ' WHERE ' + where.join(' AND ') : ''} ${orderBy} LIMIT 1`;
  return queryOne(sql, values);
}

function find(filter = {}, sort = {}) {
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
  if (filter.is_current !== undefined) { where.push('is_current = ?'); values.push(filter.is_current ? 1 : 0); }
  if (filter._id) { where.push('id = ?'); values.push(filter._id); }

  let orderBy = 'id ASC';
  if (sort.length) orderBy = `length ${sort.length === -1 ? 'DESC' : 'ASC'}`;
  if (sort.habit_id && sort.habit_id === -1) orderBy = 'length DESC';

  const sql = `SELECT ${STREAK_FIELDS} FROM streaks${where.length ? ' WHERE ' + where.join(' AND ') : ''} ORDER BY ${orderBy}`;
  return queryAll(sql, values);
}

function create(data) {
  run(
    'INSERT INTO streaks (habit_id, start_date, end_date, length, is_current) VALUES (?, ?, ?, ?, ?)',
    [data.habit_id, data.start_date, data.end_date, data.length, data.is_current ? 1 : 0]
  );
  return findById(lastInsertId());
}

function findById(id) {
  return queryOne(`SELECT ${STREAK_FIELDS} FROM streaks WHERE id = ?`, [id]);
}

function insertMany(docs) {
  for (const doc of docs) {
    create(doc);
  }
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
  const sql = `DELETE FROM streaks${where.length ? ' WHERE ' + where.join(' AND ') : ''}`;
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
  if (filter.is_current !== undefined) { where.push('is_current = ?'); values.push(filter.is_current ? 1 : 0); }
  const sql = `SELECT COUNT(*) AS count FROM streaks${where.length ? ' WHERE ' + where.join(' AND ') : ''}`;
  return queryOne(sql, values).count;
}

module.exports = { findOne, find, create, findById, insertMany, deleteMany, countDocuments };
