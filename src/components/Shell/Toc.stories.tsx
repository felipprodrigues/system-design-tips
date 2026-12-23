import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import LinkRow from "./LinkRow";
import Toc from "./Toc";

const items = [
  { id: "why-it-matters", title: "Why it matters" },
  { id: "how-it-works", title: "How it works" },
  { id: "where-it-goes-wrong", title: "Where this usually goes wrong" },
];

const meta = {
  title: "Shell/Toc",
  component: Toc,
  args: { items },
  decorators: [(Story) => <div style={{ width: 252 }}><Story /></div>],
} satisfies Meta<typeof Toc>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Rest: Story = {};

export const Current: Story = {
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getAllByRole("link", { name: "How it works" })[0];
    link.setAttribute("aria-current", "location");
    await expect(link).toHaveAttribute("aria-current", "location");
  },
};

export const Hover: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.hover(within(canvasElement).getAllByRole("link", { name: "Why it matters" })[0]);
  },
};

export const DisclosureClosed: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("details")).not.toHaveAttribute("open");
  },
};

export const DisclosureOpen: Story = {
  play: async ({ canvasElement }) => {
    const details = canvasElement.querySelector("details")!;
    details.open = true;
    await expect(details).toHaveAttribute("open");
  },
};

export const Rows: Story = {
  render: () => (
    <div style={{ width: 320 }}>
      <LinkRow href="/concepts/caching-strategies" title="Caching strategies" meta="12 min" />
      <LinkRow href="/concepts/load-balancing" title="Load balancing" />
    </div>
  ),
};
