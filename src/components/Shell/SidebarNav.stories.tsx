import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import SidebarNav from "./SidebarNav";

const meta = {
  title: "Shell/SidebarNav",
  component: SidebarNav,
  decorators: [
    (Story) => (
      <div style={{ width: 252, background: "var(--sd-surface)" }}>
        <Story />
      </div>
    ),
  ],
  parameters: { nextjs: { navigation: { pathname: "/" } } },
} satisfies Meta<typeof SidebarNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Rest: Story = {
  parameters: { nextjs: { navigation: { pathname: "/frontend" } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole("link", { current: "page" })).toHaveLength(1);
  },
};

export const Current: Story = {
  parameters: { nextjs: { navigation: { pathname: "/case-studies" } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { current: "page" })).toHaveTextContent("Case studies");
  },
};

export const AncestorOpen: Story = {
  parameters: {
    nextjs: { navigation: { pathname: "/concepts/load-balancing" } },
    localStorage: { "sd-nav-collapsed": ["system-design-concepts"] },
  },
  play: async ({ canvasElement }) => {
    const link = await within(canvasElement).findByRole("link", { current: "page" });
    await expect(link.closest("details")).toHaveAttribute("open");
  },
};

export const Statuses: Story = {
  parameters: {
    localStorage: { "sd-completed": ["cap-theorem"], "sd-visited": ["cap-theorem", "load-balancing"] },
  },
  play: async ({ canvasElement }) => {
    const text = () => canvasElement.textContent ?? "";
    await waitFor(() => expect(text()).toContain(", learned"));
    await expect(text()).toContain(", in progress");
  },
};

export const CollapsedGroup: Story = {
  parameters: { localStorage: { "sd-nav-collapsed": ["exercises"] } },
  play: async ({ canvasElement }) => {
    const summary = await within(canvasElement).findByText("Exercises");
    await expect(summary.closest("details")).not.toHaveAttribute("open");
  },
};

export const NestedChild: Story = {
  parameters: { nextjs: { navigation: { pathname: "/concepts/cap-theorem" } } },
  play: async ({ canvasElement }) => {
    const link = await within(canvasElement).findByRole("link", { current: "page" });
    await expect(link.closest("ul")?.closest("ul")).not.toBeNull();
  },
};

export const Levels: Story = {
  parameters: { nextjs: { navigation: { pathname: "/concepts/load-balancing" } } },
  play: async ({ canvasElement }) => {
    const link = await within(canvasElement).findByRole("link", { current: "page" });
    await expect(link.closest("details")?.closest("details")).not.toBeNull();
  },
};

export const SingleLinkSection: Story = {
  play: async ({ canvasElement }) => {
    const link = await within(canvasElement).findByRole("link", { name: "About" });
    await expect(link.closest("details")).toBeNull();
  },
};
