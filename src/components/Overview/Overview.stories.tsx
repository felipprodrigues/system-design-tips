import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { groups } from "@/lib/concepts";
import Overview from "./Overview";

const meta = {
  title: "Pages/Overview",
  component: Overview,
  parameters: { layout: "padded", nextjs: { navigation: { pathname: "/" } } },
} satisfies Meta<typeof Overview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstVisit: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 1, name: "Learn system design by building a solid foundation." })).toBeInTheDocument();
    await expect(canvas.getByText("Start learning", { selector: "p" })).toBeInTheDocument();
    await expect(canvas.getByRole("heading", { name: "Browse by topic" })).toBeInTheDocument();
  },
};

export const Returning: Story = {
  parameters: {
    localStorage: {
      "sd-completed": ["request-lifecycle"],
      "sd-visited": ["request-lifecycle"],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Continue learning", { selector: "p" })).toBeInTheDocument();
  },
};

export const PartlyDone: Story = {
  parameters: {
    localStorage: {
      "sd-completed": groups[0].concepts.map((c) => c.slug),
      "sd-visited": groups[0].concepts.map((c) => c.slug),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Done")).toBeInTheDocument();
    await expect(canvas.getByText("Next")).toBeInTheDocument();
  },
};
