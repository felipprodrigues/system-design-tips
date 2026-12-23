import Link from "next/link";
import BuyMeACoffee from "../Support/BuyMeACoffee";
import ThemeToggle from "../ThemeToggle/ThemeToggle";
import ShellFrame from "./ShellFrame";
import SidebarNav from "./SidebarNav";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ShellFrame
      brand={<Link href="/">System Design Bits</Link>}
      controls={
        <>
          <BuyMeACoffee />
          <ThemeToggle />
        </>
      }
      sidebar={<SidebarNav />}
    >
      {children}
    </ShellFrame>
  );
}
