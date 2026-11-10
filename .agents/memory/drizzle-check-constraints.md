---
name: Drizzle check constraint synchronization
description: Development database handling when a Drizzle CHECK expression changes.
---

After changing an existing Drizzle `CHECK` expression, verify the live PostgreSQL definition with `pg_get_constraintdef`; in this project, `drizzle-kit push` reported no changes while the development constraint still held the old expression. A narrowly scoped development `ALTER TABLE` may be required to replace the constraint.

**Why:** An unapplied check change can reject valid canonical data even when the TypeScript schema and typechecks look correct.

**How to apply:** Compare the checked-in schema with the development constraint after push. If they differ, confirm affected row counts first, then apply the minimal development-only constraint/data migration and recheck the live definition. Handle production only through the approved publish migration workflow.
