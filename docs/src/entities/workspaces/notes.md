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
}

class Notes {
  id
  workspaceId
  groupId
  afterId
  name
}

Notes <|-- Workspaces : values

NoteValues <|-- Notes : values
```
