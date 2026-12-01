import "./globals.css";
import Navbar from "./components/Navbar";

export const metadata = {
  title: "Food Finder 🍽️ — Recipes, Nutrition & Blog",
  description: "Search any recipe — get ingredients, instructions & nutrition",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-base text-[#e8e9f0] antialiased">
        <Navbar />
        {children}
      </body>
    </html>
  );
}
