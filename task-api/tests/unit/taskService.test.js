const taskService = require('../../src/services/taskService');

describe('taskService Unit Tests', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('create', () => {
    test('creates a task with default parameters', () => {
      const task = taskService.create({ title: 'Test Task' });
      expect(task).toHaveProperty('id');
      expect(task.title).toBe('Test Task');
      expect(task.description).toBe('');
      expect(task.status).toBe('todo');
      expect(task.priority).toBe('medium');
      expect(task.dueDate).toBeNull();
      expect(task.assignee).toBeNull();
      expect(task.completedAt).toBeNull();
      expect(task).toHaveProperty('createdAt');
    });

    test('creates a task with custom parameters and trims string inputs', () => {
      const task = taskService.create({
        title: '   Trimmed Title   ',
        description: '   Trimmed Description   ',
        status: 'in_progress',
        priority: 'high',
        dueDate: '2026-10-01T00:00:00.000Z',
        assignee: '  John Doe  ',
      });
      expect(task.title).toBe('Trimmed Title');
      expect(task.description).toBe('Trimmed Description');
      expect(task.status).toBe('in_progress');
      expect(task.priority).toBe('high');
      expect(task.dueDate).toBe('2026-10-01T00:00:00.000Z');
      expect(task.assignee).toBe('John Doe');
      expect(task.completedAt).toBeNull();
    });

    test('handles non-string title, description, and assignee gracefully in create', () => {
      const task = taskService.create({
        title: 123,
        description: null,
        assignee: 456,
      });
      expect(task.title).toBe(123);
      expect(task.description).toBeNull();
      expect(task.assignee).toBe(456);
    });

    test('sets completedAt timestamp if task is created with done status', () => {
      const task = taskService.create({ title: 'Already Done', status: 'done' });
      expect(task.status).toBe('done');
      expect(task.completedAt).not.toBeNull();
    });
  });

  describe('getAll & findById', () => {
    test('getAll returns all tasks', () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      const tasks = taskService.getAll();
      expect(tasks).toHaveLength(2);
    });

    test('findById returns task when found and null when not found', () => {
      const created = taskService.create({ title: 'Task 1' });
      expect(taskService.findById(created.id)).toEqual(created);
      expect(taskService.findById('non-existent-id')).toBeNull();
    });
  });

  describe('getByStatus', () => {
    test('filters tasks by exact status match', () => {
      taskService.create({ title: 'Task Todo', status: 'todo' });
      taskService.create({ title: 'Task In Progress', status: 'in_progress' });
      taskService.create({ title: 'Task Done', status: 'done' });

      const todoTasks = taskService.getByStatus('todo');
      expect(todoTasks).toHaveLength(1);
      expect(todoTasks[0].title).toBe('Task Todo');

      const partialMatches = taskService.getByStatus('do');
      expect(partialMatches).toHaveLength(0);
    });
  });

  describe('getPaginated', () => {
    beforeEach(() => {
      for (let i = 1; i <= 25; i++) {
        taskService.create({ title: `Task ${i}` });
      }
    });

    test('page 1 returns first limit items (1-based index)', () => {
      const page1 = taskService.getPaginated(1, 10);
      expect(page1).toHaveLength(10);
      expect(page1[0].title).toBe('Task 1');
      expect(page1[9].title).toBe('Task 10');
    });

    test('page 2 returns next page of items', () => {
      const page2 = taskService.getPaginated(2, 10);
      expect(page2).toHaveLength(10);
      expect(page2[0].title).toBe('Task 11');
      expect(page2[9].title).toBe('Task 20');
    });

    test('handles invalid page or limit parameters gracefully', () => {
      const defaultPage = taskService.getPaginated('invalid', 'invalid');
      expect(defaultPage).toHaveLength(10);
      expect(defaultPage[0].title).toBe('Task 1');
    });
  });

  describe('getStats', () => {
    test('calculates correct status counts and overdue counts', () => {
      const pastDate = new Date(Date.now() - 86400000).toISOString();
      const futureDate = new Date(Date.now() + 86400000).toISOString();

      taskService.create({ title: 'Overdue Todo', status: 'todo', dueDate: pastDate });
      taskService.create({ title: 'Future Todo', status: 'todo', dueDate: futureDate });
      taskService.create({ title: 'In Progress Task', status: 'in_progress' });
      taskService.create({ title: 'Completed Past Task', status: 'done', dueDate: pastDate });

      const stats = taskService.getStats();
      expect(stats).toEqual({
        todo: 2,
        in_progress: 1,
        done: 1,
        overdue: 1,
      });
    });
  });

  describe('update', () => {
    test('updates task fields and trims string values', () => {
      const task = taskService.create({ title: 'Initial Title' });
      const updated = taskService.update(task.id, {
        title: '  Updated Title  ',
        description: '  Updated Description  ',
        assignee: '  Updated Assignee  ',
        priority: 'high',
      });
      expect(updated.title).toBe('Updated Title');
      expect(updated.description).toBe('Updated Description');
      expect(updated.assignee).toBe('Updated Assignee');
      expect(updated.priority).toBe('high');
    });

    test('handles non-string or un-trimmable update fields gracefully', () => {
      const task = taskService.create({ title: 'Initial' });
      const updated = taskService.update(task.id, {
        description: null,
        assignee: 123,
      });
      expect(updated.description).toBeNull();
      expect(updated.assignee).toBe(123);
    });

    test('updates status to done sets completedAt timestamp', () => {
      const task = taskService.create({ title: 'Task' });
      expect(task.completedAt).toBeNull();

      const updated = taskService.update(task.id, { status: 'done' });
      expect(updated.status).toBe('done');
      expect(updated.completedAt).not.toBeNull();
    });

    test('updates status when task is already done retains completedAt', () => {
      const task = taskService.create({ title: 'Task', status: 'done' });
      const origCompletedAt = task.completedAt;
      const updated = taskService.update(task.id, { status: 'done', priority: 'low' });
      expect(updated.completedAt).toBe(origCompletedAt);
    });

    test('updates status from done back to todo clears completedAt', () => {
      const task = taskService.create({ title: 'Task', status: 'done' });
      const updated = taskService.update(task.id, { status: 'todo' });
      expect(updated.status).toBe('todo');
      expect(updated.completedAt).toBeNull();
    });

    test('returns null when updating non-existent task', () => {
      expect(taskService.update('non-existent-id', { title: 'New' })).toBeNull();
    });
  });

  describe('remove', () => {
    test('removes task when it exists', () => {
      const task = taskService.create({ title: 'To Delete' });
      expect(taskService.remove(task.id)).toBe(true);
      expect(taskService.findById(task.id)).toBeNull();
    });

    test('returns false when task does not exist', () => {
      expect(taskService.remove('non-existent-id')).toBe(false);
    });
  });

  describe('completeTask', () => {
    test('marks task as completed and PRESERVES original priority', () => {
      const task = taskService.create({ title: 'Urgent Bug', priority: 'high', status: 'todo' });
      const completed = taskService.completeTask(task.id);

      expect(completed.status).toBe('done');
      expect(completed.priority).toBe('high');
      expect(completed.completedAt).not.toBeNull();
    });

    test('retains existing completedAt if already completed', () => {
      const task = taskService.create({ title: 'Done Task', status: 'done' });
      const origTimestamp = task.completedAt;
      const completed = taskService.completeTask(task.id);
      expect(completed.completedAt).toBe(origTimestamp);
    });

    test('returns null if task is not found', () => {
      expect(taskService.completeTask('non-existent-id')).toBeNull();
    });
  });

  describe('assignTask', () => {
    test('assigns task to a person and trims whitespace', () => {
      const task = taskService.create({ title: 'Feature Task' });
      const assigned = taskService.assignTask(task.id, '  Sarah Connor  ');
      expect(assigned.assignee).toBe('Sarah Connor');
    });

    test('handles non-string assignee gracefully', () => {
      const task = taskService.create({ title: 'Task' });
      const assigned = taskService.assignTask(task.id, null);
      expect(assigned.assignee).toBeNull();
    });

    test('returns null if task does not exist', () => {
      expect(taskService.assignTask('non-existent-id', 'Sarah')).toBeNull();
    });
  });
});
