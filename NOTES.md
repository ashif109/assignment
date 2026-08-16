# Submission Notes: The Untested API

## 1. Feature Implementation: `PATCH /tasks/:id/assign`

### Design Decisions & Validation
- **Input Validation:** Created `validateAssignTask(body)` in `validators.js`. It enforces that `assignee` is present in the body, must be a string, and cannot be empty or contain only whitespace. Invalid payloads return `400 Bad Request` with a descriptive error message.
- **Task Schema Update:** Added `assignee` field (`string | null`, defaulting to `null`) across task creation and updates. String inputs are trimmed automatically before persisting.
- **HTTP Status Codes:**
  - `200 OK`: Task found and successfully assigned. Returns updated task object.
  - `400 Bad Request`: Payload validation fails (missing `assignee`, empty string, non-string type).
  - `404 Not Found`: Task ID does not exist in the store.

---

## 2. Answers to Submission Questions

### What you'd test next if you had more time
1. **Concurrent Requests & Race Conditions:** Test how the in-memory array or database handles simultaneous write/update operations (e.g. race conditions when completing or assigning the same task concurrently).
2. **Security & Input Sanitization:** Test against XSS and injection attacks in string inputs (`title`, `description`, `assignee`).
3. **Boundary & Load Testing:** Benchmark memory usage and response latency with 10,000+ tasks in store, and verify performance under high throughput using tools like `k6` or `autocannon`.
4. **Middleware Error Handling & Invalid UUID Formats:** Test behavior when invalid UUID strings or malformed URL parameter strings are supplied.

---

### Anything that surprised you in the codebase
1. **Priority Overwrite in `completeTask`:** The bug where `completeTask` hardcoded `priority: 'medium'` was surprising. In real-world workflow apps, marking a task complete should never modify its priority metadata.
2. **1-Indexed Pagination Off-By-One Offset:** The offset formula `page * limit` was a classic pitfall where standard 1-based page index requests completely skipped page 1.
3. **Inexact Substring Match on Status:** Using `t.status.includes(status)` in `getByStatus` meant searching `status=do` matched both `todo` and `done`.

---

### Questions to ask before shipping to production
1. **Persistence & Database Strategy:** Are we migrating from the current in-memory data store to a persistent database (e.g., PostgreSQL, MongoDB, Redis)? How should database transactions and indexes be structured?
2. **Authentication & Authorization:** Who is allowed to assign, edit, or delete tasks? Should we enforce RBAC (Role-Based Access Control) or multi-tenancy (user/organization level task isolation)?
3. **Audit Trails & Activity Logs:** Do we need to log history for task updates (e.g., who completed/assigned a task, timestamp history for assignment changes)?
4. **Soft Deletes vs. Hard Deletes:** Should `DELETE /tasks/:id` perform a permanent deletion or set an `isDeleted` flag / timestamp for data recovery and analytics?
5. **API Rate Limiting & Versioning:** What rate limits should be enforced per client/IP, and what is our API versioning strategy (e.g. `/v1/tasks`)?
