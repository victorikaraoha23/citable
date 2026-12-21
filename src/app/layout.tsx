import "./globals.css";
import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthKitProvider } from "@workos-inc/authkit-nextjs/components";

export const metadata: Metadata = {
  title: "Citable — Support answers backed by your knowledge",
  description:
    "Turn company documents into support answers with citations. Find unanswered questions and improve your knowledge base.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="bg-background text-foreground antialiased">
        <AuthKitProvider><ThemeProvider>{children}</ThemeProvider></AuthKitProvider>
      </body>
    </html>
  );
}
