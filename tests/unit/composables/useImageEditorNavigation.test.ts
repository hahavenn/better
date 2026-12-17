/**
 * Fixed-frame fitting without raster allocation.
 *
 * @module-tag files
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, shallowRef } from "vue";

import type { ImageEditorRect } from "~/types/media/imageEditor.js";

import useNavigation from "~/composables/useImageEditorNavigation.js";

const scopes: ReturnType<typeof effectScope>[] = [];
afterEach(() => {
  for (const scope of scopes.splice(0)) {
    scope.stop();
  }
  vi.unstubAllGlobals();
});
function create(frameValue: ImageEditorRect | null) {
  const scope = effectScope();
  scopes.push(scope);
  const size = shallowRef({
    width: 1000,
    height: 600,
  });
  const frame = shallowRef(frameValue);
  const action = vi.fn();
  const navigation = scope.run(() =>
    useNavigation({
      size,
      frame,
      signal: new AbortController().signal,
      action,
      finishInteraction: () => true,
    }),
  );
  if (!navigation) {
    throw new Error("Missing navigation scope");
  }
  const viewport = {
    clientWidth: 500,
    clientHeight: 400,
    scrollLeft: 10,
    scrollTop: 20,
  } as HTMLElement;
  vi.stubGlobal("getComputedStyle", () => ({
    width: "500px",
    height: "400px",
    paddingLeft: "16px",
    paddingRight: "16px",
    paddingTop: "16px",
    paddingBottom: "16px",
  }));
  navigation.viewportRef.value = viewport;
  return {
    navigation,
    viewport,
    frame,
    size,
    action,
  };
}

describe("fixed crop navigation", () => {
  it("fits the frame inside padded bounds and keeps its screen position while the photo pans", async () => {
    const { navigation, viewport, frame } = create({
      x: 200,
      y: 100,
      width: 400,
      height: 400,
    });
    navigation.fitCanvas();
    expect(navigation.canvasStyle.value).toEqual({
      width: "920px",
      height: "552px",
    });
    expect(navigation.canvasOffset.value).toEqual({
      x: -134,
      y: -92,
    });
    expect(viewport.scrollLeft).toBe(0);
    expect(viewport.scrollTop).toBe(0);
    frame.value = {
      x: 250,
      y: 150,
      width: 400,
      height: 400,
    };
    await nextTick();
    expect(navigation.canvasOffset.value).toEqual({
      x: -180,
      y: -138,
    });
    expect(navigation.canvasScale.value).toBe(0.92);
  });
  it("fits small originals without upscaling the visible frame", () => {
    const { navigation, size } = create({
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    });
    size.value = {
      width: 100,
      height: 100,
    };
    navigation.fitCanvas();
    expect(navigation.canvasStyle.value).toEqual({
      width: "100px",
      height: "100px",
    });
    expect(navigation.canvasOffset.value).toEqual({
      x: 184,
      y: 134,
    });
  });
  it("restores ordinary fitted navigation and clears old offsets when reset to 100%", async () => {
    const { navigation, frame, viewport, action } = create({
      x: 200,
      y: 100,
      width: 400,
      height: 400,
    });
    navigation.fitCanvas();
    frame.value = null;
    await nextTick();
    expect(navigation.canvasStyle.value).toEqual({
      width: "468px",
      height: "280.8px",
    });
    navigation.canvasOffset.value = {
      x: 20,
      y: -30,
    };
    viewport.scrollLeft = 15;
    viewport.scrollTop = 25;
    navigation.setZoom(1);
    expect(navigation.canvasOffset.value).toEqual({
      x: 0,
      y: 0,
    });
    expect(viewport.scrollLeft).toBe(0);
    expect(viewport.scrollTop).toBe(0);
    expect(action).toHaveBeenCalledWith("zoom");
  });
});
