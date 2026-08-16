# Bug Report: The Untested API

This document details the bugs identified during unit and integration test development for the Task Manager API, along with root cause analysis and resolution details.

---

## Summary of Bugs

| Bug ID | Severity | Component | Summary | Status |
|--------|----------|-----------|---------|--------|
| **BUG-01** | High | `taskService.js` | Status filtering uses substring matching instead of exact equality | Fixed |
| **BUG-02** | High | `taskService.js` | 1-indexed pagination offset calculation skips the first page | Fixed |
| **BUG-03** | High | `taskService.js` | `completeTask` overwrites existing task `priority` to `'medium'` | Fixed |
| **BUG-04** | Medium | `routes/tasks.js` | Status filtering and pagination query parameters are mutually exclusive | Fixed |
| **BUG-05** | Medium | `routes/tasks.js` | Missing `GET /tasks/:id` endpoint | Fixed |
| **BUG-06** | Low | `taskService.js` | Updating task status to `'done'` via `update` or `create` does not set `completedAt` timestamp | Fixed |

---

## Detailed Bug Reports

### BUG-01: Inexact Status Matching in `getByStatus`

- **Location:** `src/services/taskService.js` (line 9)
- **Expected Behavior:** `getByStatus('todo')` should only return tasks whose `status` is exactly `'todo'`. `getByStatus('do')` should return an empty array `[]`.
- **Actual Behavior:** The original implementation was:
  ```javascript
  const getByStatus = (status) => tasks.filter((t) => t.status.includes(status));
  ```
  Calling `getByStatus('do')` matched both `'todo'` and `'done'`, causing data leakage across status filters.
- **How Discovered:** Discovered via unit test `getByStatus filters tasks by exact status match`.
- **Fix Implemented:** Updated match condition to strict equality:
  ```javascript
  const getByStatus = (status) => tasks.filter((t) => t.status === status);
  ```

---

### BUG-02: Pagination Off-By-One Offset Calculation

- **Location:** `src/services/taskService.js` (line 11-14)
- **Expected Behavior:** Requesting `GET /tasks?page=1&limit=10` should return the first 10 tasks (indices 0 to 9).
- **Actual Behavior:** The original calculation was:
  ```javascript
  const offset = page * limit;
  return tasks.slice(offset, offset + limit);
  ```
  When `page=1` and `limit=10`, `offset` evaluated to `10`, which skipped items 0-9 and returned page 2 instead.
- **How Discovered:** Discovered during integration testing when asserting that `page=1` returned item 1.
- **Fix Implemented:** Updated 1-indexed offset calculation:
  ```javascript
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, parseInt(limit, 10) || 10);
  const offset = (pageNum - 1) * limitNum;
  return tasks.slice(offset, offset + limitNum);
  ```

---

### BUG-03: `completeTask` Overwriting Task Priority

- **Location:** `src/services/taskService.js` (line 63-77)
- **Expected Behavior:** Calling `PATCH /tasks/:id/complete` should update `status` to `'done'` and set `completedAt`, while leaving the task's existing `priority` unchanged.
- **Actual Behavior:** The original code hardcoded `priority: 'medium'`:
  ```javascript
  const updated = {
    ...task,
    priority: 'medium', // Overwrites priority!
    status: 'done',
    completedAt: new Date().toISOString(),
  };
  ```
  This mutated high-priority or low-priority tasks to medium priority upon completion.
- **How Discovered:** Discovered during unit testing of `completeTask` when inspecting object properties post-completion.
- **Fix Implemented:** Removed the hardcoded `priority: 'medium'` property override to preserve `task.priority`.

---

### BUG-04: Mutual Exclusion of Status Filtering and Pagination

- **Location:** `src/routes/tasks.js` (line 11-28)
- **Expected Behavior:** Requesting `GET /tasks?status=todo&page=1&limit=5` should filter tasks by status `todo` AND paginate the result set.
- **Actual Behavior:** The original route handler used early returns:
  ```javascript
  if (status) {
    const tasks = taskService.getByStatus(status);
    return res.json(tasks); // Ignores page and limit!
  }
  ```
- **How Discovered:** Discovered during integration testing for combined query parameter endpoints.
- **Fix Implemented:** Refactored `GET /tasks` handler to apply status filtering first, followed by pagination slicing if query parameters are present.

---

### BUG-05: Missing `GET /tasks/:id` Endpoint

- **Location:** `src/routes/tasks.js`
- **Expected Behavior:** A `GET /tasks/:id` route should exist, returning `200 OK` with the task object if found, or `404 Not Found` if the ID does not exist.
- **Actual Behavior:** While `taskService.findById(id)` was defined in `taskService.js`, no corresponding route handler was implemented in `routes/tasks.js`.
- **How Discovered:** Code review and endpoint audit against `ASSIGNMENT.md` API specification.
- **Fix Implemented:** Added `router.get('/:id', ...)` handler in `routes/tasks.js`.

---

### BUG-06: Inconsistent `completedAt` Timestamp Management

- **Location:** `src/services/taskService.js` (`create` & `update`)
- **Expected Behavior:** When a task is created or updated with `status: 'done'`, `completedAt` should be populated with an ISO 8601 timestamp. If status changes away from `'done'`, `completedAt` should be set to `null`.
- **Actual Behavior:** `create()` initialized `completedAt: null` regardless of status. `update()` did not manage `completedAt` when status changed.
- **How Discovered:** Edge case unit testing of task lifecycle transitions.
- **Fix Implemented:** Added timestamp state synchronization in both `create` and `update` functions.
