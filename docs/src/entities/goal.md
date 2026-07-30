# Goal

The user <u><b>goal</b></u> is an entity created by the user to track progress toward a specific achievement. A <u><b>goal</b></u> can contain <u><b>steps</b></u> to be completed, which may also include <u><b>sub-steps</b></u>

## Relationships

The relationships between goals, steps and sub-steps shown on this diagram:

```mermaid
---
Relationships between goals, steps and sub-steps
---
classDiagram
  class Goal {
    String id
    String name
    String description
  }

  class Steps {
    String id
    String goal_id
    String name
    String description
  }

  class SubSteps {
    String id
    String step_id
    String name
    String description
  }

  Goal *-- Steps : goal_id
  Steps *-- SubSteps : step_id
```

## Type definitions

Type definitions used for frontend and backend

Location -> [`shared/types/goal/index.ts`](https://github.com/hahavenn/better/tree/main/shared/types/goal/index.ts)

### Goals

<<< ../../../shared/types/goal/index.ts#goal

### Steps

<<< ../../../shared/types/goal/index.ts#step

### Sub-steps

<<< ../../../shared/types/goal/index.ts#subStep

## Database schemas

Location -> [`server/db/schemas/goal.ts`](https://github.com/hahavenn/better/tree/main/server/db/schemas/goal.ts)

### Goals

<<< ../../../server/db/schemas/goal.ts#goal

### Steps

<<< ../../../server/db/schemas/goal.ts#step

### Sub-steps

<<< ../../../server/db/schemas/goal.ts#subStep
