/**
 * Administrative diagnostics pages.
 *
 * @module-tag admin
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";

import { ADMIN_ENDPOINTS } from "~~/shared/constants/admin.js";

import DatePicker from "~/components/shared/DatePicker/DatePicker.vue";
import UiTag from "~/components/ui/Tag/UiTag.vue";
import Logs from "~/pages/admin/logs.vue";
import Project from "~/pages/admin/project.vue";
import Reports from "~/pages/admin/reports.vue";

const request = vi.hoisted(() => vi.fn());
vi.mock("~/composables/useSafeFetch.js", () => ({
  default: () => request,
}));
enableAutoUnmount(afterEach);
afterEach(() => {
  request.mockReset();
  document.body.innerHTML = "";
});
it("filters by inclusive file dates, resets both boundaries and loads entries only on demand", async () => {
  const files = [
    "01",
    "02",
    "03",
    "04",
  ].map((day) => ({
    name: `2026-12-${day}.log`,
    category: "general",
    size: 20,
    modifiedAt: "2026-12-25T12:00:00.000Z",
  }));
  request
    .mockResolvedValueOnce({
      ok: true,
      data: {
        files,
      },
    })
    .mockResolvedValueOnce({
      ok: true,
      data: {
        items: [],
      },
    });
  const wrapper = await mountSuspended(Logs);
  await flushPromises();
  const [from, to] = wrapper.findAllComponents(DatePicker);
  from?.vm.$emit("update:modelValue", "2026-12-02");
  to?.vm.$emit("update:modelValue", "2026-12-03");
  await wrapper.vm.$nextTick();
  const selector = '[data-action-log="admin.logs.open"]';
  expect(wrapper.findAll(selector)).toHaveLength(2);
  expect(wrapper.text()).toContain("2026-12-02.log");
  expect(wrapper.text()).toContain("2026-12-03.log");
  expect(
    wrapper.find('[data-action-log="admin.logs.clearGroup.open"]').exists(),
  ).toBe(false);
  await wrapper
    .get('[data-action-log="admin.logs.resetDates"]')
    .trigger("click");
  expect(wrapper.findAll(selector)).toHaveLength(4);
  expect(request).toHaveBeenCalledTimes(1);
  await wrapper.get(selector).trigger("click");
  await flushPromises();
  expect(request.mock.calls[1]?.[0]).toBe(ADMIN_ENDPOINTS.entries);
  expect(request.mock.calls[1]?.[1].query).toEqual({
    category: "general",
    file: "2026-12-01.log",
  });
});
it("pairs type and status tags in the feedback list", {
  tags: [
    "error-reports",
  ],
}, async () => {
  request.mockResolvedValueOnce({
    ok: true,
    data: {
      items: [
        {
          id: "report",
          type: "suggestion",
          status: "resolved",
          description: "Feedback",
          createdAt: "2026-12-25T12:00:00.000Z",
        },
      ],
      hasMore: false,
    },
  });
  const wrapper = await mountSuspended(Reports);
  await flushPromises();
  expect(
    wrapper
      .findAllComponents(UiTag)
      .map((tag) => tag.props("label"))
      .sort(),
  ).toEqual([
    "Resolved",
    "Suggestion",
  ]);
  expect(wrapper.get('[data-action-log="admin.report.open"]').text()).toBe(
    "Open",
  );
});
it("lists build and runtime versions and releases the page signal on navigation", async () => {
  request.mockResolvedValueOnce({
    ok: true,
    data: {
      version: "0.0.0",
      node: "26",
      postgres: "16",
      dependencies: [
        {
          name: "nuxt",
          range: "^4",
          installed: "4.1.0",
        },
      ],
      devDependencies: [],
    },
  });
  const wrapper = await mountSuspended(Project);
  await flushPromises();
  expect(wrapper.findAll("li").map((row) => row.text())).toEqual([
    "Better 0.0.0",
    "Node.js 26",
    "PostgreSQL 16",
  ]);
  expect(wrapper.text()).toContain("(devDependencies)");
  expect(wrapper.text()).toContain("4.1.0");
  const signal = request.mock.calls[0]?.[1].signal;
  expect(signal.aborted).toBe(false);
  wrapper.unmount();
  expect(signal.aborted).toBe(true);
});
