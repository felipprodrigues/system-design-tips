import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import ShellFrame from "./ShellFrame";
import ShellHeader from "./ShellHeader";
import SkipLink from "./SkipLink";

const brand = <a href="#home">System Design Bits</a>;
const controls = <button type="button">Theme</button>;

const meta = {
  title: "Shell/Header",
  component: ShellHeader,
  parameters: { layout: "fullscreen" },
  args: { leading: null, brand, controls },
} satisfies Meta<typeof ShellHeader>;

export default meta;

export const Desktop: StoryObj<typeof meta> = {
  globals: { viewport: { value: "desktop" } },
};

export const Mobile: StoryObj<typeof meta> = {
  globals: { viewport: { value: "mobile1" } },
};

export const SkipLinkFocused: StoryObj<typeof meta> = {
  render: (args) => (
    <>
      <SkipLink />
      <ShellHeader {...args} />
    </>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    await expect(document.activeElement).toBe(within(canvasElement).getByText("Skip to main content"));
  },
};

export const ToggleStates: StoryObj<typeof meta> = {
  render: () => (
    <ShellFrame brand={brand} controls={controls} sidebar={<nav aria-label="Placeholder">Sidebar</nav>}>
      Content
    </ShellFrame>
  ),
  globals: { viewport: { value: "desktop" } },
  play: async ({ canvasElement }) => {
    const toggle = within(canvasElement).getByRole("button", { name: "Navigation sidebar" });
    await expect(toggle.getAttribute("aria-expanded")).toBe("true");
    await userEvent.click(toggle);
    await expect(toggle.getAttribute("aria-expanded")).toBe("false");
  },
};
