'use client';

const NUTRIENTS = ['Calories', 'Protein', 'Fat', 'Carbohydrates', 'Fiber', 'Sugar', 'Sodium'];

export default function RecipeModal({ detail, onClose }) {
  if (!detail) return null;

  const content = detail.type === 'loading' ? null : detail;

  return (
    <div className="overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <button className="modalClose" onClick={onClose}>✕</button>
        {!content && <div className="status">Loading recipe…</div>}
        {content?.type === 'spoon' && <SpoonView r={content.data} />}
        {content?.type === 'mealdb' && <MealDBView m={content.data} />}
      </div>
    </div>
  );
}

function SpoonView({ r }) {
  const nutr = (r.nutrition?.nutrients || []).filter((x) => NUTRIENTS.includes(x.name));
  return (
    <>
      <img src={r.image} alt={r.title} />
      <h2>{r.title}</h2>
      <div className="source">
        ⏱ {r.readyInMinutes} min · 👥 {r.servings} servings
        {r.sourceUrl && <> · <a href={r.sourceUrl} target="_blank" rel="noreferrer">Original recipe ↗</a></>}
      </div>

      <section>
        <h4>Nutrition (per serving)</h4>
        <div className="nutriGrid">
          {nutr.map((x) => (
            <div className="nutriBox" key={x.name}>
              <div className="v">
                {Math.round(x.amount)}
                {x.unit === 'mg' ? 'mg' : x.unit === 'g' ? 'g' : ''}
              </div>
              <div className="l">{x.name === 'Carbohydrates' ? 'Carbs' : x.name}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h4>Ingredients</h4>
        <ul>
          {r.extendedIngredients?.map((i, idx) => <li key={idx}>{i.original}</li>)}
        </ul>
      </section>

      <section>
        <h4>Instructions</h4>
        {r.analyzedInstructions?.[0]?.steps ? (
          <ol>
            {r.analyzedInstructions[0].steps.map((s, idx) => <li key={idx}>{s.step}</li>)}
          </ol>
        ) : (
          <p className="note">No step-by-step instructions available — check the original recipe link.</p>
        )}
      </section>
    </>
  );
}

function MealDBView({ m }) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const ing = m[`strIngredient${i}`];
    const meas = m[`strMeasure${i}`];
    if (ing && ing.trim()) ingredients.push(`${meas?.trim() ? meas.trim() + ' ' : ''}${ing.trim()}`);
  }
  return (
    <>
      <img src={m.strMealThumb} alt={m.strMeal} />
      <h2>{m.strMeal}</h2>
      <div className="source">
        🌍 {m.strArea || ''} · 🍴 {m.strCategory || ''}
        {m.strSource && <> · <a href={m.strSource} target="_blank" rel="noreferrer">Original ↗</a></>}
      </div>

      <p className="note">
        💡 Basic mode has no nutrition data. Add a free Spoonacular key for calories, protein, carbs &amp; more.
      </p>

      <section>
        <h4>Ingredients</h4>
        <ul>{ingredients.map((i, idx) => <li key={idx}>{i}</li>)}</ul>
      </section>

      <section>
        <h4>Instructions</h4>
        <ol>
          {m.strInstructions.split(/\r?\n/).filter((x) => x.trim()).map((s, idx) => <li key={idx}>{s}</li>)}
        </ol>
      </section>

      {m.strYoutube && (
        <section>
          <h4>Video</h4>
          <a href={m.strYoutube} target="_blank" rel="noreferrer">▶ Watch on YouTube</a>
        </section>
      )}
    </>
  );
}
