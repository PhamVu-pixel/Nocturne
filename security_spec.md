# Nocturne Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every document in `/tasks/{taskId}` must declare `ownerId == request.auth.uid`. Unauthenticated users and non-owners cannot read, list, create, update, or delete tasks.
2. **Verified Identity**: Write operations (`create`, `update`, `delete`) require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Provenance**: `ownerId`, `createdAt`, and `addedAtLabel` cannot be altered after document creation.
4. **Server Timestamps**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Strict Schema & Bounds**: No unknown/shadow keys are permitted (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update). Strings and arrays are strictly bounded (`title` 1–200 chars, `notes` 0–4000 chars, `subtasks` max 30 items, `taskId` matches `^[a-zA-Z0-9_\-]+$` max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read**: `GET /tasks/task-1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User Read**: `GET /tasks/task-1` (`ownerId: "alice"`) as `uid: "bob"` -> `PERMISSION_DENIED`.
3. **Unscoped List Query**: `LIST /tasks` without `where("ownerId", "==", uid)` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: `CREATE /tasks/task-9` with `ownerId: "alice"` as `uid: "bob"` -> `PERMISSION_DENIED`.
5. **Unverified Email Write**: `CREATE /tasks/task-9` as `uid: "bob"` with `email_verified: false` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: `CREATE /tasks/task-9` including extra field `isAdmin: true` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: `CREATE /tasks/bad$id..with..chars` -> `PERMISSION_DENIED`.
8. **Title Overflow / Empty Title**: `CREATE /tasks/task-9` with `title: ""` or 201+ chars -> `PERMISSION_DENIED`.
9. **Client-Spoofed Timestamp**: `CREATE /tasks/task-9` with `createdAt` != `request.time` -> `PERMISSION_DENIED`.
10. **Owner Reassignment on Update**: `UPDATE /tasks/task-1` changing `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
11. **Malformed Reminder Time**: `UPDATE /tasks/task-1` setting `reminderTime: "99:99"` -> `PERMISSION_DENIED`.
12. **Unbounded Subtasks / Cross-User Delete**: `UPDATE /tasks/task-1` with 31 subtasks or `DELETE /tasks/task-1` as non-owner -> `PERMISSION_DENIED`.
