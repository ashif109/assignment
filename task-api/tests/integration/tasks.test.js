const request = require('supertest');
const app = require('../../src/app');
const taskService = require('../../src/services/taskService');

describe('Tasks API Integration Tests', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('GET /tasks/stats', () => {
    test('returns task status counts and overdue counts', async () => {
      const pastDate = new Date(Date.now() - 86400000).toISOString();
      taskService.create({ title: 'Task 1', status: 'todo', dueDate: pastDate });
      taskService.create({ title: 'Task 2', status: 'in_progress' });
      taskService.create({ title: 'Task 3', status: 'done' });

      const res = await request(app).get('/tasks/stats');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        todo: 1,
        in_progress: 1,
        done: 1,
        overdue: 1,
      });
    });
  });

  describe('GET /tasks', () => {
    test('returns empty array when no tasks exist', async () => {
      const res = await request(app).get('/tasks');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    test('returns all tasks', async () => {
      taskService.create({ title: 'Task A' });
      taskService.create({ title: 'Task B' });

      const res = await request(app).get('/tasks');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    test('filters tasks by status', async () => {
      taskService.create({ title: 'Task 1', status: 'todo' });
      taskService.create({ title: 'Task 2', status: 'done' });

      const res = await request(app).get('/tasks?status=done');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].title).toBe('Task 2');
    });

    test('paginates task list with page query parameter only', async () => {
      for (let i = 1; i <= 15; i++) {
        taskService.create({ title: `Task ${i}` });
      }

      const res = await request(app).get('/tasks?page=2');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(5);
      expect(res.body[0].title).toBe('Task 11');
    });

    test('paginates task list with limit query parameter only', async () => {
      for (let i = 1; i <= 15; i++) {
        taskService.create({ title: `Task ${i}` });
      }

      const res = await request(app).get('/tasks?limit=5');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(5);
      expect(res.body[0].title).toBe('Task 1');
    });

    test('paginates task list accurately with both page and limit (1-indexed)', async () => {
      for (let i = 1; i <= 15; i++) {
        taskService.create({ title: `Task ${i}` });
      }

      const resPage1 = await request(app).get('/tasks?page=1&limit=10');
      expect(resPage1.status).toBe(200);
      expect(resPage1.body).toHaveLength(10);
      expect(resPage1.body[0].title).toBe('Task 1');

      const resPage2 = await request(app).get('/tasks?page=2&limit=10');
      expect(resPage2.status).toBe(200);
      expect(resPage2.body).toHaveLength(5);
      expect(resPage2.body[0].title).toBe('Task 11');
    });

    test('supports combined status filter and pagination', async () => {
      for (let i = 1; i <= 6; i++) {
        taskService.create({ title: `Todo Task ${i}`, status: 'todo' });
      }
      taskService.create({ title: 'Done Task', status: 'done' });

      const res = await request(app).get('/tasks?status=todo&page=1&limit=3');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(3);
      expect(res.body[0].title).toBe('Todo Task 1');
      expect(res.body[2].title).toBe('Todo Task 3');
    });
  });

  describe('GET /tasks/:id', () => {
    test('returns single task by ID', async () => {
      const task = taskService.create({ title: 'Single Task' });
      const res = await request(app).get(`/tasks/${task.id}`);
      expect(res.status).toBe(200);
      expect(res.body.id).toBe(task.id);
      expect(res.body.title).toBe('Single Task');
    });

    test('returns 404 if task is not found', async () => {
      const res = await request(app).get('/tasks/non-existent-id');
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Task not found' });
    });
  });

  describe('POST /tasks', () => {
    test('creates a new task and returns 201 Created', async () => {
      const payload = {
        title: 'New API Task',
        description: 'Testing POST route',
        priority: 'high',
      };

      const res = await request(app).post('/tasks').send(payload);
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.title).toBe('New API Task');
      expect(res.body.priority).toBe('high');
      expect(res.body.status).toBe('todo');
      expect(res.body.assignee).toBeNull();
    });

    test('returns 400 when title is missing or empty', async () => {
      const res1 = await request(app).post('/tasks').send({});
      expect(res1.status).toBe(400);
      expect(res1.body.error).toBe('title is required and must be a non-empty string');

      const res2 = await request(app).post('/tasks').send({ title: '   ' });
      expect(res2.status).toBe(400);
    });

    test('returns 400 when status is invalid', async () => {
      const res = await request(app).post('/tasks').send({ title: 'Valid', status: 'invalid' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('status must be one of');
    });

    test('returns 400 when dueDate is invalid', async () => {
      const res = await request(app).post('/tasks').send({ title: 'Valid', dueDate: 'bad-date' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('dueDate must be a valid ISO date string');
    });
  });

  describe('PUT /tasks/:id', () => {
    test('updates an existing task', async () => {
      const task = taskService.create({ title: 'Original Title' });
      const res = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ title: 'Updated Title', priority: 'high' });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Updated Title');
      expect(res.body.priority).toBe('high');
    });

    test('returns 404 for non-existent task ID', async () => {
      const res = await request(app)
        .put('/tasks/non-existent-id')
        .send({ title: 'Updated' });
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Task not found' });
    });

    test('returns 400 for invalid update payload', async () => {
      const task = taskService.create({ title: 'Task' });
      const res = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ priority: 'super-high' });
      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /tasks/:id', () => {
    test('deletes existing task and returns 204 No Content', async () => {
      const task = taskService.create({ title: 'To Delete' });
      const res = await request(app).delete(`/tasks/${task.id}`);
      expect(res.status).toBe(204);
      expect(taskService.findById(task.id)).toBeNull();
    });

    test('returns 404 when deleting non-existent task', async () => {
      const res = await request(app).delete('/tasks/non-existent-id');
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Task not found' });
    });
  });

  describe('PATCH /tasks/:id/complete', () => {
    test('marks task as complete, sets completedAt, and preserves priority', async () => {
      const task = taskService.create({ title: 'High Priority Task', priority: 'high' });
      const res = await request(app).patch(`/tasks/${task.id}/complete`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('done');
      expect(res.body.priority).toBe('high');
      expect(res.body.completedAt).not.toBeNull();
    });

    test('returns 404 when completing non-existent task', async () => {
      const res = await request(app).patch('/tasks/non-existent-id/complete');
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Task not found' });
    });
  });

  describe('PATCH /tasks/:id/assign', () => {
    test('assigns task to a user and returns updated task', async () => {
      const task = taskService.create({ title: 'Unassigned Task' });
      const res = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: 'Alex Mercer' });

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(task.id);
      expect(res.body.assignee).toBe('Alex Mercer');
    });

    test('returns 400 when assignee is missing or empty string', async () => {
      const task = taskService.create({ title: 'Task' });

      const res1 = await request(app).patch(`/tasks/${task.id}/assign`).send({});
      expect(res1.status).toBe(400);
      expect(res1.body.error).toBe('assignee is required and must be a non-empty string');

      const res2 = await request(app).patch(`/tasks/${task.id}/assign`).send({ assignee: '   ' });
      expect(res2.status).toBe(400);

      const res3 = await request(app).patch(`/tasks/${task.id}/assign`).send({ assignee: 12345 });
      expect(res3.status).toBe(400);
    });

    test('returns 404 when assigning non-existent task', async () => {
      const res = await request(app)
        .patch('/tasks/non-existent-id/assign')
        .send({ assignee: 'Alex' });
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Task not found' });
    });
  });

  describe('Error handling middleware in app.js', () => {
    test('catches errors and returns 500 Internal Server Error', async () => {
      const spy = jest.spyOn(taskService, 'getAll').mockImplementationOnce(() => {
        throw new Error('Database error simulation');
      });
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const res = await request(app).get('/tasks');
      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: 'Internal server error' });

      spy.mockRestore();
      consoleSpy.mockRestore();
    });
  });
});
