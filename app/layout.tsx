import type { Metadata } from "next";
import "../src/styles.css";

export const metadata: Metadata = {
  title: "Hive & Harvest",
  description: "Pollination grower and operations portal",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
