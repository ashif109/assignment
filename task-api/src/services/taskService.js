const { v4: uuidv4 } = require('uuid');

let tasks = [];

const getAll = () => [...tasks];

const findById = (id) => tasks.find((t) => t.id === id) || null;

const getByStatus = (status) => tasks.filter((t) => t.status === status);

const getPaginated = (page, limit) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, parseInt(limit, 10) || 10);
  const offset = (pageNum - 1) * limitNum;
  return tasks.slice(offset, offset + limitNum);
};

const getStats = () => {
  const now = new Date();
  const counts = { todo: 0, in_progress: 0, done: 0 };
  let overdue = 0;

  tasks.forEach((t) => {
    if (counts[t.status] !== undefined) counts[t.status]++;
    if (t.dueDate && t.status !== 'done' && new Date(t.dueDate) < now) {
      overdue++;
    }
  });

  return { ...counts, overdue };
};

const create = ({ title, description = '', status = 'todo', priority = 'medium', dueDate = null, assignee = null }) => {
  const task = {
    id: uuidv4(),
    title: typeof title === 'string' ? title.trim() : title,
    description: typeof description === 'string' ? description.trim() : description,
    status,
    priority,
    dueDate,
    assignee: typeof assignee === 'string' ? assignee.trim() : assignee,
    completedAt: status === 'done' ? new Date().toISOString() : null,
    createdAt: new Date().toISOString(),
  };
  tasks.push(task);
  return task;
};

const update = (id, fields) => {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const currentTask = tasks[index];
  const updated = { ...currentTask, ...fields };

  if (fields.title && typeof fields.title === 'string') {
    updated.title = fields.title.trim();
  }
  if (fields.description !== undefined && typeof fields.description === 'string') {
    updated.description = fields.description.trim();
  }
  if (fields.assignee !== undefined && typeof fields.assignee === 'string') {
    updated.assignee = fields.assignee.trim();
  }

  if (fields.status !== undefined) {
    if (fields.status === 'done' && currentTask.status !== 'done') {
      updated.completedAt = new Date().toISOString();
    } else if (fields.status !== 'done' && currentTask.status === 'done') {
      updated.completedAt = null;
    }
  }

  tasks[index] = updated;
  return updated;
};

const remove = (id) => {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return false;

  tasks.splice(index, 1);
  return true;
};

const completeTask = (id) => {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const task = tasks[index];
  const updated = {
    ...task,
    status: 'done',
    completedAt: task.completedAt || new Date().toISOString(),
  };

  tasks[index] = updated;
  return updated;
};

const assignTask = (id, assignee) => {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const updated = {
    ...tasks[index],
    assignee: typeof assignee === 'string' ? assignee.trim() : assignee,
  };

  tasks[index] = updated;
  return updated;
};

const _reset = () => {
  tasks = [];
};

module.exports = {
  getAll,
  findById,
  getByStatus,
  getPaginated,
  getStats,
  create,
  update,
  remove,
  completeTask,
  assignTask,
  _reset,
};
