const { queryAll, queryOne, run, lastInsertId } = require('../config/db');

const HABIT_FIELDS = `id AS _id, user_id, name, icon, category, description, frequency_type,
  frequency_days, frequency_count, custom_interval, time_of_day, target_value, target_unit,
  color_theme, start_date, reminder_enabled, reminder_time, is_archived, created_at, updated_at`;

function parseHabit(row) {
  if (!row) return null;
  if (typeof row.frequency_days === 'string') {
    try { row.frequency_days = JSON.parse(row.frequency_days); } catch (e) { row.frequency_days = []; }
  }
  return row;
}

function find(filter = {}) {
  const where = [];
  const values = [];
  if (filter.user_id) { where.push('user_id = ?'); values.push(filter.user_id); }
  if (filter.is_archived !== undefined) { where.push('is_archived = ?'); values.push(filter.is_archived ? 1 : 0); }
  if (filter.category) { where.push('category = ?'); values.push(filter.category); }
  if (filter.frequency_type) { where.push('frequency_type = ?'); values.push(filter.frequency_type); }
  if (filter._id) { where.push('id = ?'); values.push(filter._id); }
  const sql = `SELECT ${HABIT_FIELDS} FROM habits${where.length ? ' WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC`;
  return queryAll(sql, values).map(parseHabit);
}

function findOne(filter) {
  const results = find(filter);
  return results.length > 0 ? results[0] : null;
}

function findById(id) {
  return parseHabit(queryOne(`SELECT ${HABIT_FIELDS} FROM habits WHERE id = ?`, [id]));
}

function create(data) {
  const fd = JSON.stringify(data.frequency_days || []);
  run(
    `INSERT INTO habits (user_id, name, icon, category, description, frequency_type, frequency_days,
      frequency_count, custom_interval, time_of_day, target_value, target_unit, color_theme,
      start_date, reminder_enabled, reminder_time, is_archived)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [data.user_id, data.name, data.icon || 'Dumbbell', data.category || 'Health', data.description || '',
     data.frequency_type || 'daily', fd, data.frequency_count || null, data.custom_interval || null,
     data.time_of_day || 'Anytime', data.target_value || null, data.target_unit || '',
     data.color_theme || '#0d9488', data.start_date, data.reminder_enabled ? 1 : 0,
     data.reminder_time || '09:00', data.is_archived ? 1 : 0]
  );
  return findById(lastInsertId());
}

function update(id, fields) {
  const allowed = ['name', 'icon', 'category', 'description', 'frequency_type', 'frequency_days',
    'frequency_count', 'custom_interval', 'time_of_day', 'target_value', 'target_unit',
    'color_theme', 'start_date', 'reminder_enabled', 'reminder_time', 'is_archived'];
  const setClauses = [];
  const values = [];
  for (const key of allowed) {
    if (fields[key] !== undefined) {
      let val = fields[key];
      if (key === 'frequency_days') val = JSON.stringify(val);
      if (key === 'reminder_enabled' || key === 'is_archived') val = val ? 1 : 0;
      setClauses.push(`${key} = ?`);
      values.push(val);
    }
  }
  if (setClauses.length > 0) {
    values.push(id);
    run(`UPDATE habits SET ${setClauses.join(', ')}, updated_at = datetime('now') WHERE id = ?`, values);
  }
  return findById(id);
}

function findOneAndUpdate(filter, updateData, options = {}) {
  const habit = findOne(filter);
  if (!habit) return null;
  const updated = update(habit._id, updateData);
  if (options.new) return updated;
  return habit;
}

function countDocuments(filter = {}) {
  const where = [];
  const values = [];
  if (filter.user_id) { where.push('user_id = ?'); values.push(filter.user_id); }
  if (filter.is_archived !== undefined) { where.push('is_archived = ?'); values.push(filter.is_archived ? 1 : 0); }
  if (filter._id) { where.push('id = ?'); values.push(filter._id); }
  const sql = `SELECT COUNT(*) AS count FROM habits${where.length ? ' WHERE ' + where.join(' AND ') : ''}`;
  return queryOne(sql, values).count;
}

function deleteMany(filter = {}) {
  const where = [];
  const values = [];
  if (filter.user_id) { where.push('user_id = ?'); values.push(filter.user_id); }
  if (filter.habit_id && !filter._id) { where.push('id = ?'); values.push(filter.habit_id); }
  if (filter._id) { where.push('id = ?'); values.push(filter._id); }
  const sql = `DELETE FROM habits${where.length ? ' WHERE ' + where.join(' AND ') : ''}`;
  return run(sql, values);
}

function deleteOne(filter) {
  return deleteMany(filter);
}

module.exports = { find, findOne, findById, create, update, findOneAndUpdate, countDocuments, deleteMany, deleteOne };
