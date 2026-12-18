export const metadata = {
  title: "Citable",
  description: "Self-improving support chatbot with citations",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
