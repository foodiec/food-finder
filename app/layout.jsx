import "./globals.css";

export const metadata = {
  title: "Food Finder 🍽️ — Recipes & Nutrition",
  description: "Search any recipe — get ingredients, instructions & nutrition",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
