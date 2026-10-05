# Notes workspace

```mermaid
classDiagram

<!--@include: ./_schema.md -->

class NoteValues {
  id
  noteId
  type
  value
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
  canBeComplete
  createdAt
  updatedAt
}

Notes <|-- Workspaces : values

NoteValues <|-- Notes : values
```
