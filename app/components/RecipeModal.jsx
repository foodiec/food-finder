'use client';

const NUTRIENTS = ['Calories', 'Protein', 'Fat', 'Carbohydrates', 'Fiber', 'Sugar', 'Sodium'];

export default function RecipeModal({ detail, onClose }) {
  if (!detail) return null;

  const content = detail.type === 'loading' ? null : detail;

  return (
    <div
      className="fixed inset-0 bg-black/65 flex items-start justify-center overflow-y-auto py-[30px] px-4 z-10"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-panel border border-line rounded-2xl max-w-[720px] w-full p-6 relative max-[640px]:p-4">
        <button
          className="absolute top-3.5 right-3.5 w-[34px] h-[34px] rounded-full bg-[#2c3040] text-[#cfd2df] text-base flex items-center justify-center cursor-pointer hover:bg-[#3a3f55]"
          onClick={onClose}
        >
          ✕
        </button>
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
      <img className="w-full max-h-[300px] object-cover rounded-xl mb-4" src={r.image} alt={r.title} />
      <h2 className="mb-1 text-xl font-bold">{r.title}</h2>
      <div className="text-[0.8rem] text-mut mb-3.5">
        ⏱ {r.readyInMinutes} min · 👥 {r.servings} servings
        {r.sourceUrl && <> · <a className="text-orange-400" href={r.sourceUrl} target="_blank" rel="noreferrer">Original recipe ↗</a></>}
      </div>

      <section className="mt-[18px]">
        <h4 className="text-orange-400 mb-2 text-[0.95rem] uppercase tracking-wide font-semibold">Nutrition (per serving)</h4>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-2.5">
          {nutr.map((x) => (
            <div className="bg-[#262a3a] rounded-[10px] p-2.5 text-center" key={x.name}>
              <div className="text-[1.15rem] font-bold text-white">
                {Math.round(x.amount)}
                {x.unit === 'mg' ? 'mg' : x.unit === 'g' ? 'g' : ''}
              </div>
              <div className="text-[0.72rem] text-mut mt-0.5">{x.name === 'Carbohydrates' ? 'Carbs' : x.name}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-[18px]">
        <h4 className="text-orange-400 mb-2 text-[0.95rem] uppercase tracking-wide font-semibold">Ingredients</h4>
        <ul className="pl-[18px] text-[#cfd2df] leading-[1.8] text-[0.93rem] list-disc">
          {r.extendedIngredients?.map((i, idx) => <li key={idx}>{i.original}</li>)}
        </ul>
      </section>

      <section className="mt-[18px]">
        <h4 className="text-orange-400 mb-2 text-[0.95rem] uppercase tracking-wide font-semibold">Instructions</h4>
        {r.analyzedInstructions?.[0]?.steps ? (
          <ol className="pl-[18px] text-[#cfd2df] leading-[1.8] text-[0.93rem] list-decimal">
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
      <img className="w-full max-h-[300px] object-cover rounded-xl mb-4" src={m.strMealThumb} alt={m.strMeal} />
      <h2 className="mb-1 text-xl font-bold">{m.strMeal}</h2>
      <div className="text-[0.8rem] text-mut mb-3.5">
        🌍 {m.strArea || ''} · 🍴 {m.strCategory || ''}
        {m.strSource && <> · <a className="text-orange-400" href={m.strSource} target="_blank" rel="noreferrer">Original ↗</a></>}
      </div>

      <p className="note">
        💡 Basic mode has no nutrition data. Add a free Spoonacular key in .env.local for calories, protein, carbs &amp; more.
      </p>

      <section className="mt-[18px]">
        <h4 className="text-orange-400 mb-2 text-[0.95rem] uppercase tracking-wide font-semibold">Ingredients</h4>
        <ul className="pl-[18px] text-[#cfd2df] leading-[1.8] text-[0.93rem] list-disc">
          {ingredients.map((i, idx) => <li key={idx}>{i}</li>)}
        </ul>
      </section>

      <section className="mt-[18px]">
        <h4 className="text-orange-400 mb-2 text-[0.95rem] uppercase tracking-wide font-semibold">Instructions</h4>
        <ol className="pl-[18px] text-[#cfd2df] leading-[1.8] text-[0.93rem] list-decimal">
          {m.strInstructions.split(/\r?\n/).filter((x) => x.trim()).map((s, idx) => <li key={idx}>{s}</li>)}
        </ol>
      </section>

      {m.strYoutube && (
        <section className="mt-[18px]">
          <h4 className="text-orange-400 mb-2 text-[0.95rem] uppercase tracking-wide font-semibold">Video</h4>
          <a className="text-orange-400" href={m.strYoutube} target="_blank" rel="noreferrer">▶ Watch on YouTube</a>
        </section>
      )}
    </>
  );
}
