const {
  validateCreateTask,
  validateUpdateTask,
  validateAssignTask,
  VALID_STATUSES,
  VALID_PRIORITIES,
} = require('../../src/utils/validators');

describe('Validators Unit Tests', () => {
  describe('validateCreateTask', () => {
    test('returns error when body is not an object or null', () => {
      expect(validateCreateTask(null)).toBe('request body must be an object');
      expect(validateCreateTask(123)).toBe('request body must be an object');
      expect(validateCreateTask('string')).toBe('request body must be an object');
    });

    test('returns error when title is missing, not a string, or whitespace', () => {
      expect(validateCreateTask({})).toBe('title is required and must be a non-empty string');
      expect(validateCreateTask({ title: 123 })).toBe('title is required and must be a non-empty string');
      expect(validateCreateTask({ title: '   ' })).toBe('title is required and must be a non-empty string');
    });

    test('returns error when status is invalid', () => {
      const result = validateCreateTask({ title: 'Valid Task', status: 'invalid_status' });
      expect(result).toBe(`status must be one of: ${VALID_STATUSES.join(', ')}`);
    });

    test('returns error when priority is invalid', () => {
      const result = validateCreateTask({ title: 'Valid Task', priority: 'extreme' });
      expect(result).toBe(`priority must be one of: ${VALID_PRIORITIES.join(', ')}`);
    });

    test('returns error when dueDate is an invalid date string', () => {
      const result = validateCreateTask({ title: 'Valid Task', dueDate: 'not-a-date' });
      expect(result).toBe('dueDate must be a valid ISO date string');
    });

    test('returns null for a valid task payload', () => {
      const validPayload = {
        title: 'Complete assignment',
        description: 'Write unit tests',
        status: 'todo',
        priority: 'high',
        dueDate: '2026-12-31T23:59:59.000Z',
      };
      expect(validateCreateTask(validPayload)).toBeNull();
    });

    test('returns null when optional fields are omitted', () => {
      expect(validateCreateTask({ title: 'Simple Task' })).toBeNull();
    });
  });

  describe('validateUpdateTask', () => {
    test('returns error when body is null or not an object', () => {
      expect(validateUpdateTask(null)).toBe('request body must be an object');
      expect(validateUpdateTask(undefined)).toBe('request body must be an object');
    });

    test('returns error when title is defined but empty or not a string', () => {
      expect(validateUpdateTask({ title: '' })).toBe('title must be a non-empty string');
      expect(validateUpdateTask({ title: '   ' })).toBe('title must be a non-empty string');
      expect(validateUpdateTask({ title: 999 })).toBe('title must be a non-empty string');
    });

    test('returns error when status is invalid', () => {
      expect(validateUpdateTask({ status: 'unknown' })).toBe(`status must be one of: ${VALID_STATUSES.join(', ')}`);
    });

    test('returns error when priority is invalid', () => {
      expect(validateUpdateTask({ priority: 'urgent' })).toBe(`priority must be one of: ${VALID_PRIORITIES.join(', ')}`);
    });

    test('returns error when dueDate is invalid', () => {
      expect(validateUpdateTask({ dueDate: 'invalid-date' })).toBe('dueDate must be a valid ISO date string');
    });

    test('returns error when assignee is invalid', () => {
      expect(validateUpdateTask({ assignee: '' })).toBe('assignee must be a non-empty string or null');
      expect(validateUpdateTask({ assignee: 123 })).toBe('assignee must be a non-empty string or null');
    });

    test('returns null for valid update payload', () => {
      expect(validateUpdateTask({ title: 'Updated Title', status: 'in_progress', assignee: 'Alice' })).toBeNull();
      expect(validateUpdateTask({ assignee: null })).toBeNull();
      expect(validateUpdateTask({})).toBeNull();
    });
  });

  describe('validateAssignTask', () => {
    test('returns error when body is not an object', () => {
      expect(validateAssignTask(null)).toBe('request body must be an object');
    });

    test('returns error when assignee is missing, empty, whitespace, or not a string', () => {
      expect(validateAssignTask({})).toBe('assignee is required and must be a non-empty string');
      expect(validateAssignTask({ assignee: '' })).toBe('assignee is required and must be a non-empty string');
      expect(validateAssignTask({ assignee: '   ' })).toBe('assignee is required and must be a non-empty string');
      expect(validateAssignTask({ assignee: 12345 })).toBe('assignee is required and must be a non-empty string');
    });

    test('returns null for valid assignee payload', () => {
      expect(validateAssignTask({ assignee: 'Bob Smith' })).toBeNull();
    });
  });
});
