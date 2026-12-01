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
  const [status, setStatus] = useState('Search a recipe, or pick filters from the sidebar 👈');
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
      setStatus('Type a recipe name, or pick filters from the sidebar 👈');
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
        setStatus('Basic mode: pick Veg / Breakfast / Dessert / Cuisine in the sidebar to browse, or type a recipe name. (Add a Spoonacular key in .env.local for Non-veg, Lunch, Dinner & Snack filters.)');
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

  // ---------- Random recipe (respects sidebar filters) ----------
  const spoonMatchesFilters = (r) => {
    if (cuisine && !(r.cuisines || []).includes(cuisine)) return false;
    if (maxCal) {
      const cal = r.nutrition?.nutrients?.find((n) => n.name === 'Calories')?.amount;
      if (cal && cal > Number(maxCal)) return false;
    }
    return true;
  };

  const randomRecipe = async () => {
    setResults(null);
    setDetail(null);
    setStatus('Rolling the dice… 🎲');
    const key = getKey();
    if (key) {
      try {
        // tags support diet + meal type; cuisine & calories checked client-side
        const tags = [];
        if (diet === 'veg') tags.push('vegetarian');
        if (diet === 'vegan') tags.push('vegan');
        if (meal) tags.push(SPOON_TYPES[meal]);
        let url = `${SPOON}/recipes/random?number=1&apiKey=${key}`;
        if (tags.length) url += `&tags=${encodeURIComponent(tags.join(','))}`;

        let r = null;
        for (let i = 0; i < 4; i++) {
          const res = await fetch(url);
          if (!res.ok) throw new Error('Spoonacular error ' + res.status);
          const data = await res.json();
          const cand = data.recipes[0];
          if (!cuisine && !maxCal) { r = cand; break; }
          if (spoonMatchesFilters(cand)) { r = cand; break; }
          r = cand; // keep last candidate as fallback
        }
        if (!r) throw new Error('No recipe returned');
        setDetail({ type: 'spoon', data: r });
        setStatus('Feeling lucky? Search for something, or roll 🎲 again.');
      } catch {
        await mealDBRandom();
      }
    } else {
      await mealDBRandom();
    }
  };

  const mealDBRandom = async () => {
    const wantCat = BASIC_CATS[meal] || (diet === 'veg' ? 'Vegetarian' : diet === 'vegan' ? 'Vegan' : null);
    const nonveg = diet === 'nonveg';
    let last = null;
    for (let i = 0; i < 12; i++) {
      const res = await fetch(`${MEALDB}/random.php`);
      const data = await res.json();
      const m = data.meals[0];
      last = m;
      const catOk = !wantCat
        ? true
        : nonveg ? NONVEG_CATS.includes(m.strCategory) : m.strCategory === wantCat;
      const areaOk = !cuisine || m.strArea === cuisine;
      if (catOk && areaOk) { setDetail({ type: 'mealdb', data: m }); return; }
    }
    // couldn't match all filters — show the last random pick with a note
    setStatus('🎲 Couldn\'t find a random recipe matching all filters — showing a random one instead.');
    setDetail({ type: 'mealdb', data: last });
  };

  // ---------- Render ----------
  return (
    <div className="flex items-start gap-5 max-w-[1240px] mx-auto p-4 max-[900px]:flex-col">
      <aside className="w-[250px] shrink-0 bg-panel border border-line rounded-2xl p-[18px] sticky top-[76px] max-[900px]:w-full max-[900px]:static">
        <h3 className="text-[0.95rem] mb-1">🎛️ Filters</h3>

        <label htmlFor="fDiet" className="block text-[0.72rem] uppercase tracking-wider text-mut mt-3.5 mb-1.5">Diet</label>
        <select id="fDiet" className="field" value={diet} onChange={(e) => setDiet(e.target.value)}>
          <option value="">Any diet</option>
          <option value="veg">🥬 Veg</option>
          <option value="nonveg">🍗 Non-veg</option>
          <option value="vegan">🌱 Vegan</option>
        </select>

        <label htmlFor="fMeal" className="block text-[0.72rem] uppercase tracking-wider text-mut mt-3.5 mb-1.5">Meal type</label>
        <select id="fMeal" className="field" value={meal} onChange={(e) => setMeal(e.target.value)}>
          <option value="">Any meal</option>
          <option value="breakfast">🍳 Breakfast</option>
          <option value="lunch">🍱 Lunch</option>
          <option value="dinner">🍛 Dinner</option>
          <option value="snack">🍿 Snack</option>
          <option value="dessert">🍰 Dessert</option>
        </select>

        <label htmlFor="fCuisine" className="block text-[0.72rem] uppercase tracking-wider text-mut mt-3.5 mb-1.5">Cuisine</label>
        <select id="fCuisine" className="field" value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
          <option value="">Any cuisine</option>
          {CUISINES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <label htmlFor="fCal" className="block text-[0.72rem] uppercase tracking-wider text-mut mt-3.5 mb-1.5">Max calories / serving</label>
        <input
          id="fCal" type="number" className="field" value={maxCal} min="50" step="50"
          onChange={(e) => setMaxCal(e.target.value)} placeholder="e.g. 500"
        />

        <button className="btn btn-secondary h-[38px] text-[0.85rem] w-full mt-3" onClick={clearFilters}>✕ Clear filters</button>
        <button className="btn btn-primary w-full mt-3" onClick={randomRecipe}>🎲 Surprise me</button>
        <p className="text-dim text-[0.72rem] mt-2.5 leading-relaxed">
          Filters apply to search <b className="text-mut">and</b> to Surprise me 🎲
        </p>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="text-center pt-7 pb-4 px-4">
          <h1 className="text-[1.9rem] font-bold bg-gradient-to-r from-orange-400 to-pink-500 bg-clip-text text-transparent">
            Find your next favorite meal
          </h1>
          <p className="text-mut mt-1.5 text-[0.95rem]">
            Search any recipe — get ingredients, instructions &amp; nutrition
          </p>
        </header>

        <div className="bg-panel border border-line rounded-[18px] p-4 shadow-[0_10px_30px_rgba(0,0,0,0.35)] max-[640px]:p-3">
          <div className="flex gap-2.5 flex-wrap">
            <select
              className="h-12 px-3.5 rounded-xl border border-line bg-[#12141d] text-[0.95rem] text-[#e8e9f0] outline-none cursor-pointer transition-colors hover:border-[#3d4257] focus:border-orange-400"
              value={mode} onChange={(e) => setMode(e.target.value)}
            >
              <option value="name">🔍 By name</option>
              <option value="ingredients">🥕 By ingredients</option>
            </select>
            <div className="relative flex-1 min-w-[240px]">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[0.95rem] opacity-55 pointer-events-none">🔍</span>
              <input
                className="searchInput"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') onSearchClick(); }}
                placeholder={mode === 'ingredients'
                  ? 'Ingredients you have, comma-separated... e.g. chicken, rice, garlic'
                  : 'Search a recipe... e.g. pasta, biryani, pancakes'}
              />
            </div>
            <button className="btn btn-primary max-[640px]:flex-1 max-[640px]:min-w-[140px]" onClick={onSearchClick}>Search</button>
          </div>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4 my-6 mb-16">
          {results === null && <div className="status">{status}</div>}

          {results?.map((item) => {
            const d = item.data;
            if (item.type === 'spoon') {
              const isIngredientMode = Array.isArray(d.usedIngredients);
              const nutr = (d.nutrition?.nutrients || []).filter((x) =>
                ['Calories', 'Protein', 'Fat', 'Carbohydrates'].includes(x.name));
              return (
                <div className="card" key={d.id} onClick={() => openSpoon(d.id, getKey())}>
                  <img className="w-full h-40 object-cover block" src={d.image} alt={d.title} loading="lazy" />
                  <div className="p-3.5">
                    <h3 className="text-base font-semibold leading-snug">{d.title}</h3>
                    <div className="mt-1.5 text-[0.8rem] text-mut flex gap-2.5 flex-wrap">
                      {d.readyInMinutes && <span>⏱ {d.readyInMinutes} min</span>}
                      {d.servings && <span>👥 {d.servings} servings</span>}
                    </div>
                    <div className="mt-2 flex gap-2 flex-wrap">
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
                <img className="w-full h-40 object-cover block" src={d.strMealThumb} alt={d.strMeal} loading="lazy" />
                <div className="p-3.5">
                  <h3 className="text-base font-semibold leading-snug">{d.strMeal}</h3>
                  <div className="mt-1.5 text-[0.8rem] text-mut flex gap-2.5 flex-wrap">
                    {d.strArea && <span>🌍 {d.strArea}</span>}
                    {d.strCategory && <span>🍴 {d.strCategory}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <RecipeModal detail={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
