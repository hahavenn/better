# Notes workspace

```mermaid
classDiagram

<!--@include: ./_schema.md -->

class NoteValues {
  id
  noteId
  type
  value
  canBeComplete
  complete
  createdAt
  updatedAt
}

class Notes {
  id
  workspaceId
  groupId
  afterId
  name
  createdAt
  updatedAt
}

Notes <|-- Workspaces : values

NoteValues <|-- Notes : values
```
