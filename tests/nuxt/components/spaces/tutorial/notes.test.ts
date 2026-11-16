/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UiTutorialStep } from "~/components/ui/Tutorial/types.js";

import { NOTES_TUTORIAL_EVENTS } from "~/constants/spaces/tutorialEvents/notes.js";
import { NOTES_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/notes.js";

import { SpaceTutorialEventChannelKey } from "~/components/spaces/tutorial/provideInject.js";

import NotesTutorial from "~/components/spaces/tutorial/notes/index.vue";

const updateStepsMock = vi.fn();
const unsubscribeMock = vi.fn();
let tutorialEventListener: ((event: string) => void) | undefined;

describe("NotesTutorial", () => {
  beforeEach(() => {
    tutorialEventListener = undefined;
    unsubscribeMock.mockReset();
    updateStepsMock.mockReset();
  });

  it("provides only Notes-owned steps and advances after a created note", async () => {
    const wrapper = await mountSuspended(NotesTutorial, {
      global: {
        provide: {
          [SpaceTutorialEventChannelKey as symbol]: {
            emit: vi.fn(),
            subscribe(listener: (event: string) => void) {
              tutorialEventListener = listener;
              return unsubscribeMock;
            },
          },
        },
      },
      props: {
        "onUpdate:steps": updateStepsMock,
        steps: [],
      },
    });
    const steps = updateStepsMock.mock.calls.at(-1)?.[0] as UiTutorialStep[];

    expect(steps.map((step) => step.id)).toEqual([
      "notes-add-note",
      "notes-create-note",
      "notes-note-menu",
      "notes-add-item",
      "notes-create-item",
      "notes-attach-files",
      "notes-item-actions",
      "notes-item-menu",
    ]);
    expect(steps.map((step) => step.target)).toEqual([
      NOTES_TUTORIAL_TARGETS.ADD_NOTE,
      NOTES_TUTORIAL_TARGETS.CREATE_NOTE_FORM,
      NOTES_TUTORIAL_TARGETS.NOTE_MENU,
      NOTES_TUTORIAL_TARGETS.ADD_ITEM,
      NOTES_TUTORIAL_TARGETS.CREATE_ITEM_FORM,
      NOTES_TUTORIAL_TARGETS.ATTACH_FILES,
      NOTES_TUTORIAL_TARGETS.ITEM_ROW,
      NOTES_TUTORIAL_TARGETS.ITEM_MENU,
    ]);
    expect(steps[0]).toMatchObject({
      advanceOnTargetClick: true,
    });
    expect("optional" in (steps[0] ?? {})).toBe(false);
    expect(steps.slice(1).every((step) => step.optional)).toBe(true);
    expect(
      steps.find((step) => step.id === "notes-attach-files"),
    ).toMatchObject({
      nextAction: "none",
      optional: true,
    });
    expect(steps.at(-1)?.nextAction).toBe("close");
    expect(steps.some((step) => step.id.startsWith("space-"))).toBe(false);

    tutorialEventListener?.(NOTES_TUTORIAL_EVENTS.NOTE_CREATED);
    expect(wrapper.emitted("advance")).toEqual([
      [
        "notes-create-note",
      ],
    ]);

    wrapper.unmount();
    expect(unsubscribeMock).toHaveBeenCalledOnce();
  });
});
