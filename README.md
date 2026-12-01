# Food Finder — Next.js + React

Search recipes by **name** or by **ingredients**, with **nutrition** and a full **filter bar**:

- 🥗 **Diet** — Veg / Non-veg / Vegan
- 🕒 **Meal type** — Breakfast / Lunch / Dinner / Snack / Dessert
- 🌍 **Cuisine** — Indian, Italian, Chinese, Mexican, Thai, Japanese, American, British, Mediterranean
- 🔥 **Max calories** per serving
- 🎲 **Surprise me** — random recipe

- **Basic mode** (default): [TheMealDB](https://www.themealdb.com/api.php) — works instantly, no API key
- **Full mode**: [Spoonacular](https://spoonacular.com/food-api) — adds nutrition, ingredient matching, calorie filter (free key, 50 points/day)

The UI stays clean — no key input. To enable Full mode, add a free Spoonacular key:

1. Get one at [spoonacular.com/food-api](https://spoonacular.com/food-api) (instant signup, no card)
2. Create a `.env.local` file in this folder with:
   ```
   NEXT_PUBLIC_SPOONACULAR_KEY=your_key_here
   ```
3. Restart `npm run dev`

(If a key was previously entered in the browser, it's still used automatically.)

## Run

```bash
npm install
npm run dev
```

Open **http://localhost:3000** (or the port Next prints if 3000 is busy)

