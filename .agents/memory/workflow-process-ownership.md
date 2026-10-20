---
name: Workflow process ownership
description: Workflow status and actual listener ownership can diverge in this workspace.
---

A failed managed workflow launch does not establish that the application's earlier server has stopped. Verify the listening process separately before treating a port conflict as a configuration error.

**Why:** A managed web launch reported an occupied port while an earlier Vite process from the same artifact, with the expected package command and working directory, was still serving it. Existing port configuration was already correct.

**How to apply:** Establish process command, artifact working directory, parent command and listener ownership before any termination. Prefer the existing managed workflow, preserve correct configuration, and never stop an unidentified listener or unrelated service. A healthy HTTP response alone does not prove the managed workflow owns that listener.
