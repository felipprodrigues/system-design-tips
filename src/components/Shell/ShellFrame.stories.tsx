import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import ShellFrame from "./ShellFrame";

const meta = {
  title: "Shell/Layouts",
  component: ShellFrame,
  parameters: { layout: "fullscreen" },
  args: {
    brand: <a href="#home">System Design Bits</a>,
    controls: <button type="button">Theme</button>,
    sidebar: <nav aria-label="Placeholder sidebar" style={{ padding: 16 }}>Placeholder sidebar</nav>,
    children: null,
  },
} satisfies Meta<typeof ShellFrame>;

export default meta;

function Sample({ width }: { width?: number }) {
  return (
    <div style={{ padding: 24, maxWidth: width, margin: "0 auto" }}>
      <h1>Sample content</h1>
      <p>Placeholder body.</p>
    </div>
  );
}

export const Standard: StoryObj<typeof meta> = { args: { children: <Sample width={720} /> } };
export const Documentation: StoryObj<typeof meta> = { args: { children: <Sample width={880} /> } };
export const Wide: StoryObj<typeof meta> = { args: { children: <Sample /> } };

export const Rail: StoryObj<typeof meta> = {
  args: { children: <Sample width={720} /> },
  parameters: { localStorage: { "sd-nav-collapsed": ["sidebar"] }, nextjs: { navigation: { pathname: "/frontend" } } },
  globals: { viewport: { value: "desktop" } },
  beforeEach: () => {
    document.documentElement.dataset.sidebar = "collapsed";
    return () => {
      delete document.documentElement.dataset.sidebar;
    };
  },
  play: async ({ canvasElement }) => {
    const toggle = within(canvasElement).getByRole("button", { name: "Navigation sidebar" });
    await waitFor(() => expect(toggle).toHaveAttribute("aria-expanded", "false"));
    await expect(within(canvasElement).getByRole("link", { name: "Frontend System Design" })).toHaveAttribute("aria-current", "page");
  },
};
