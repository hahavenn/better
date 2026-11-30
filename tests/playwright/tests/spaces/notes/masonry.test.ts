import { expect, type Page } from "@playwright/test";

import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const ITEM_COUNTS = [
  5,
  0,
  2,
  1,
  3,
  0,
  4,
  1,
  2,
  0,
] as const;

function __getNoteName(index: number) {
  return `Masonry note ${index + 1}`;
}

const NOTE_NAMES = ITEM_COUNTS.map((_, index) => __getNoteName(index));

/**
 * Expect cards to occupy left-to-right logical columns without vertical gaps.
 *
 * @param page - Browser page showing the Notes space.
 * @param columnCount - Expected responsive column count.
 */
async function __expectMasonry(page: Page, columnCount: number) {
  const cards = NOTE_NAMES.map((name) =>
    page
      .getByRole("heading", {
        exact: true,
        name,
      })
      .locator("xpath=ancestor::li[1]"),
  );

  await expect
    .poll(async () => {
      const boxes = await Promise.all(cards.map((card) => card.boundingBox()));
      if (boxes.some((box) => box === null)) {
        return null;
      }

      const cardBoxes = boxes.filter((box) => box !== null);
      const firstRowFlowsLeftToRight = cardBoxes
        .slice(1, columnCount)
        .every((box, index) => {
          const previous = cardBoxes[index];
          return previous !== undefined && box.x > previous.x;
        });
      const followingCards = cardBoxes.slice(columnCount);
      const columnsAlign = followingCards.every((box, index) => {
        const previous = cardBoxes[index];
        return previous !== undefined && Math.abs(box.x - previous.x) <= 1;
      });
      const columnsStackWithGap = followingCards.every((box, index) => {
        const previous = cardBoxes[index];
        if (previous === undefined) {
          return false;
        }

        const gap = box.y - (previous.y + previous.height);
        return Math.abs(gap - 8) <= 1;
      });

      return {
        columnsAlign,
        columnsStackWithGap,
        firstRowFlowsLeftToRight,
        hasDifferentCardHeights:
          new Set(cardBoxes.map(({ height }) => Math.round(height))).size > 1,
      };
    })
    .toEqual({
      columnsAlign: true,
      columnsStackWithGap: true,
      firstRowFlowsLeftToRight: true,
      hasDifferentCardHeights: true,
    });
}

test(
  "stacks responsive note columns without vertical gaps",
  {
    tag: "@space/notes",
  },
  async ({ authenticated }, testInfo) => {
    const { Cookie, page, user } = authenticated;
    await SpacesHelper.create(
      [
        SpacesHelper.notes.createBaseData(user.id, {
          name: "Masonry layout",
          values: ITEM_COUNTS.map((itemCount, noteIndex) => {
            const name = __getNoteName(noteIndex);
            const items = Array.from(
              {
                length: itemCount,
              },
              (_, itemIndex) => ({
                ...NoteItemsHelper.createBaseData(null, {
                  value: `${name} item ${itemIndex + 1}`,
                }),
                noteId: null,
              }),
            );

            return {
              ...NotesHelper.createBaseData(null, {
                name,
                items,
              }),
              items,
              spaceId: null,
            };
          }),
        }),
      ],
      Cookie,
    );

    await page.goto("/en");
    await expect(
      page.getByRole("heading", {
        level: 3,
      }),
    ).toHaveText(NOTE_NAMES);

    const columnCount = testInfo.project.name.startsWith("desktop")
      ? 4
      : testInfo.project.name.startsWith("tablet")
        ? 2
        : 1;
    await __expectMasonry(page, columnCount);

    const firstCard = page
      .getByRole("heading", {
        exact: true,
        name: __getNoteName(0),
      })
      .locator("xpath=ancestor::li[1]");
    await firstCard
      .getByRole("button", {
        name: "Collapse note items",
      })
      .click();
    await __expectMasonry(page, columnCount);

    await (
      [
        [
          655,
          1,
        ],
        [
          656,
          2,
        ],
        [
          927,
          2,
        ],
        [
          928,
          3,
        ],
        [
          1279,
          3,
        ],
        [
          1280,
          4,
        ],
        [
          1583,
          4,
        ],
        [
          1584,
          5,
        ],
      ] as const
    ).reduce(async (previous, [width, columns]) => {
      await previous;
      await page.setViewportSize({
        height: 900,
        width,
      });
      await __expectMasonry(page, columns);
    }, Promise.resolve());
  },
);
