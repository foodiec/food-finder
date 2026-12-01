'use client';

import { useEffect, useState } from 'react';
import RecipeModal from './components/RecipeModal';

const SPOON = 'https://api.spoonacular.com';
const MEALDB = 'https://www.themealdb.com/api/json/v1/1';
// Key comes from .env.local (NEXT_PUBLIC_SPOONACULAR_KEY) or a previously saved browser key — no UI needed
const ENV_KEY = process.env.NEXT_PUBLIC_SPOONACULAR_KEY || '';

const SPOON_TYPES = {
  breakfast: 'breakfast',
  lunch: 'main course',
  dinner: 'main course',
  snack: 'snack',
  dessert: 'dessert',
};

// TheMealDB category names for browse-without-query
const BASIC_CATS = { breakfast: 'Breakfast', dessert: 'Dessert', veg: 'Vegetarian', vegan: 'Vegan' };
// TheMealDB categories that are meat-based → used for client-side Non-veg filtering
const NONVEG_CATS = ['Chicken', 'Beef', 'Lamb', 'Pork', 'Seafood', 'Goat'];
const VEG_CATS = ['Vegetarian', 'Vegan'];

const CUISINES = ['Indian', 'Italian', 'Chinese', 'Mexican', 'Thai', 'Japanese', 'American', 'British', 'Mediterranean'];

export default function Home() {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('name'); // 'name' | 'ingredients'
  const [diet, setDiet] = useState('');     // '' | veg | nonveg | vegan
  const [meal, setMeal] = useState('');     // '' | breakfast | lunch | dinner | snack | dessert
  const [cuisine, setCuisine] = useState('');
  const [maxCal, setMaxCal] = useState('');
  const [applied, setApplied] = useState(false);

  const [results, setResults] = useState(null); // [{type:'spoon'|'mealdb', data}]
  const [status, setStatus] = useState('Search a recipe, or pick filters to browse 🍽️');
  const [detail, setDetail] = useState(null);

  // Close modal with Escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setDetail(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Auto re-search when filters change (debounced)
  useEffect(() => {
    if (!applied) return;
    const t = setTimeout(runSearch, 500);
    return () => clearTimeout(t);
  }, [diet, meal, cuisine, maxCal]);

  const getKey = () => localStorage.getItem('spoonacular_key') || ENV_KEY;
  const hasFilters = () => !!(diet || meal || cuisine || maxCal);

  const onSearchClick = () => { setApplied(true); runSearch(); };

  const clearFilters = () => { setDiet(''); setMeal(''); setCuisine(''); setMaxCal(''); };

  const runSearch = async () => {
    const q = query.trim();
    const key = getKey();
    setResults(null);
    setDetail(null);
    if (!q && !hasFilters()) {
      setStatus('Type a recipe name, or pick a filter to browse 👇');
      return;
    }
    setStatus('Searching…');
    try {
      if (key) await searchSpoonacular(q, key);
      else await searchMealDB(q);
    } catch (e) {
      setStatus(`⚠️ ${e.message} — falling back to TheMealDB…`);
      await searchMealDB(q);
    }
  };

  // ---------- Spoonacular (full mode) ----------
  const searchSpoonacular = async (q, key) => {
    if (mode === 'ingredients') {
      if (hasFilters()) setStatus('ℹ️ Diet/meal/cuisine filters apply to name search only — showing ingredient matches…');
      const res = await fetch(`${SPOON}/recipes/findByIngredients?ingredients=${encodeURIComponent(q)}&number=12&ranking=1&apiKey=${key}`);
      if (res.status === 402) throw new Error('Spoonacular daily quota used up');
      if (res.status === 401) throw new Error('Invalid Spoonacular key');
      if (!res.ok) throw new Error('Spoonacular error ' + res.status);
      const data = await res.json();
      if (!data.length) { setStatus(`No recipes found with "${q}"`); return; }
      setResults(data.map((r) => ({ type: 'spoon', data: r })));
      return;
    }

    const p = new URLSearchParams({
      number: diet === 'nonveg' ? '24' : '12', // fetch extra since non-veg is filtered client-side
      addRecipeInformation: 'true',
      addRecipeNutrition: 'true',
      apiKey: key,
    });
    if (q) p.set('query', q);
    if (diet === 'veg') p.set('diet', 'vegetarian');
    if (diet === 'vegan') p.set('diet', 'vegan');
    if (meal) p.set('type', SPOON_TYPES[meal]);
    if (cuisine) p.set('cuisine', cuisine);
    if (maxCal) p.set('maxCalories', maxCal);

    const res = await fetch(`${SPOON}/recipes/complexSearch?${p.toString()}`);
    if (res.status === 402) throw new Error('Spoonacular daily quota used up');
    if (res.status === 401) throw new Error('Invalid Spoonacular key');
    if (!res.ok) throw new Error('Spoonacular error ' + res.status);
    const data = await res.json();
    let list = data.results || [];
    if (diet === 'nonveg') list = list.filter((r) => r.vegetarian === false && r.vegan === false);
    if (!list.length) { setStatus('No recipes match these filters 😕'); return; }
    setResults(list.map((r) => ({ type: 'spoon', data: r })));
  };

  const openSpoon = async (id, key) => {
    setDetail({ type: 'loading' });
    try {
      const res = await fetch(`${SPOON}/recipes/${id}/information?includeNutrition=true&apiKey=${key}`);
      if (!res.ok) throw new Error('Failed to load recipe');
      const r = await res.json();
      setDetail({ type: 'spoon', data: r });
    } catch (e) {
      setDetail(null);
      setStatus(`⚠️ ${e.message}`);
    }
  };

  // ---------- TheMealDB (basic mode, no key) ----------
  const searchMealDB = async (q) => {
    let url;
    if (!q) {
      // Browse by category when there's no search text
      const cat = BASIC_CATS[meal] || BASIC_CATS[diet];
      if (cat) url = `${MEALDB}/filter.php?c=${cat}`;
      else if (cuisine) url = `${MEALDB}/filter.php?a=${encodeURIComponent(cuisine)}`;
      else {
        setStatus('Basic mode: pick Veg / Breakfast / Dessert / Cuisine to browse, or type a recipe name. (Add a Spoonacular key for Non-veg, Lunch, Dinner & Snack filters.)');
        return;
      }
    } else {
      url = `${MEALDB}/search.php?s=${encodeURIComponent(q)}`;
    }
    const res = await fetch(url);
    const data = await res.json();
    let meals = data.meals || [];

    if (q) {
      // search.php returns category/area → filter client-side
      if (diet === 'veg') meals = meals.filter((m) => VEG_CATS.includes(m.strCategory));
      else if (diet === 'vegan') meals = meals.filter((m) => m.strCategory === 'Vegan');
      else if (diet === 'nonveg') meals = meals.filter((m) => NONVEG_CATS.includes(m.strCategory));
      if (meal === 'breakfast') meals = meals.filter((m) => m.strCategory === 'Breakfast');
      else if (meal === 'dessert') meals = meals.filter((m) => m.strCategory === 'Dessert');
      if (cuisine) meals = meals.filter((m) => m.strArea === cuisine);
    }

    if (!meals.length) { setStatus('No recipes match these filters 😕'); return; }
    setResults(meals.map((m) => ({ type: 'mealdb', data: m })));
  };

  const openMealDB = async (id) => {
    setDetail({ type: 'loading' });
    const res = await fetch(`${MEALDB}/lookup.php?i=${id}`);
    const data = await res.json();
    setDetail({ type: 'mealdb', data: data.meals[0] });
  };

  // ---------- Random recipe ----------
  const randomRecipe = async () => {
    setResults(null);
    setDetail(null);
    setStatus('Rolling the dice… 🎲');
    const key = getKey();
    if (key) {
      try {
        const res = await fetch(`${SPOON}/recipes/random?number=1&apiKey=${key}`);
        if (!res.ok) throw new Error('Spoonacular error ' + res.status);
        const data = await res.json();
        setDetail({ type: 'spoon', data: data.recipes[0] }); // already full info + nutrition
      } catch {
        await mealDBRandom();
      }
    } else {
      await mealDBRandom();
    }
  };

  const mealDBRandom = async () => {
    const res = await fetch(`${MEALDB}/random.php`);
    const data = await res.json();
    setDetail({ type: 'mealdb', data: data.meals[0] }); // random.php returns full meal
  };

  // ---------- Render ----------
  return (
    <main>
      <header className="hero">
        <h1>🍽️ Food Finder</h1>
        <p>Search any recipe — get ingredients, instructions &amp; nutrition</p>
      </header>

      <div className="controls">
        <div className="searchPanel">
          <div className="searchRow">
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="name">🔍 By name</option>
              <option value="ingredients">🥕 By ingredients</option>
            </select>
            <div className="searchBox">
              <span className="searchIcon">🔍</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') onSearchClick(); }}
                placeholder={mode === 'ingredients'
                  ? 'Ingredients you have, comma-separated... e.g. chicken, rice, garlic'
                  : 'Search a recipe... e.g. pasta, biryani, pancakes'}
              />
            </div>
            <button className="primary" onClick={onSearchClick}>Search</button>
            <button className="secondary" onClick={randomRecipe}>🎲 Surprise me</button>
          </div>

          <div className="divider" />

          <div className="filterRow">
          <select value={diet} onChange={(e) => setDiet(e.target.value)} title="Diet">
            <option value="">🥗 Any diet</option>
            <option value="veg">🥬 Veg</option>
            <option value="nonveg">🍗 Non-veg</option>
            <option value="vegan">🌱 Vegan</option>
          </select>
          <select value={meal} onChange={(e) => setMeal(e.target.value)} title="Meal type">
            <option value="">🕒 Any meal</option>
            <option value="breakfast">🍳 Breakfast</option>
            <option value="lunch">🍱 Lunch</option>
            <option value="dinner">🍛 Dinner</option>
            <option value="snack">🍿 Snack</option>
            <option value="dessert">🍰 Dessert</option>
          </select>
          <select value={cuisine} onChange={(e) => setCuisine(e.target.value)} title="Cuisine">
            <option value="">🌍 Any cuisine</option>
            {CUISINES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input
            type="number" value={maxCal} min="50" step="50"
            onChange={(e) => setMaxCal(e.target.value)}
            placeholder="Max calories" title="Max calories per serving"
          />
          <button className="secondary" onClick={clearFilters}>✕ Clear</button>
          </div>
        </div>
      </div>

      <div className="results">
        {results === null && <div className="status">{status}</div>}

        {results?.map((item) => {
          const d = item.data;
          if (item.type === 'spoon') {
            const isIngredientMode = Array.isArray(d.usedIngredients);
            const nutr = (d.nutrition?.nutrients || []).filter((x) =>
              ['Calories', 'Protein', 'Fat', 'Carbohydrates'].includes(x.name));
            return (
              <div className="card" key={d.id} onClick={() => openSpoon(d.id, getKey())}>
                <img src={d.image} alt={d.title} loading="lazy" />
                <div className="cardInfo">
                  <h3>{d.title}</h3>
                  <div className="cardMeta">
                    {d.readyInMinutes && <span>⏱ {d.readyInMinutes} min</span>}
                    {d.servings && <span>👥 {d.servings} servings</span>}
                  </div>
                  <div className="cardNutri">
                    {isIngredientMode
                      ? [...(d.usedIngredients || []).map((i) => `✅ ${i.name}`),
                         ...(d.missedIngredients || []).map((i) => `🛒 ${i.name}`)]
                          .map((t, j) => <span className="chip" key={j}>{t}</span>)
                      : nutr.map((x) => (
                          <span className="chip" key={x.name}>
                            <b>{Math.round(x.amount)}</b> {x.name === 'Carbohydrates' ? 'Carbs' : x.name}
                          </span>
                        ))}
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div className="card" key={d.idMeal} onClick={() => openMealDB(d.idMeal)}>
              <img src={d.strMealThumb} alt={d.strMeal} loading="lazy" />
              <div className="cardInfo">
                <h3>{d.strMeal}</h3>
                <div className="cardMeta">
                  {d.strArea && <span>🌍 {d.strArea}</span>}
                  {d.strCategory && <span>🍴 {d.strCategory}</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <RecipeModal detail={detail} onClose={() => setDetail(null)} />
    </main>
  );
}
