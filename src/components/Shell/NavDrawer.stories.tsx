import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";
import NavDrawer from "./NavDrawer";

const meta = {
  title: "Shell/NavDrawer",
  component: NavDrawer,
  args: { children: <nav aria-label="Placeholder" style={{ padding: 16 }}>Placeholder sidebar</nav> },
  globals: { viewport: { value: "mobile1" } },
} satisfies Meta<typeof NavDrawer>;

export default meta;

export const Open: StoryObj<typeof meta> = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Open navigation" }));
  },
};
