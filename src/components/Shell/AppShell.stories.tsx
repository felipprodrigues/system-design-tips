import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import AppShell from "./AppShell";

const meta = {
  title: "Features/App Shell",
  component: AppShell,
  parameters: { layout: "fullscreen", nextjs: { navigation: { pathname: "/" } } },
  args: {
    children: (
      <div style={{ padding: "34px 28px" }}>
        <p className="sd-text-sm">Page content renders here.</p>
      </div>
    ),
  },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Frame: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("navigation", { name: "Learning path" }).length).toBeGreaterThan(0);
    await expect(canvas.getByRole("button", { name: "Toggle theme" })).toBeInTheDocument();
  },
};
