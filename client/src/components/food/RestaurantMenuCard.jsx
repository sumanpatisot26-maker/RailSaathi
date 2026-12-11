import { Minus, Plus, Star, UtensilsCrossed } from 'lucide-react';

function VegIndicator({ isVeg }) {
  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
        isVeg ? 'border-emerald-400' : 'border-rose-400'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          isVeg ? 'bg-emerald-400' : 'bg-rose-400'
        }`}
      />
    </span>
  );
}

export function RestaurantMenuCard({ restaurant, cartItemsMap, onUpdateQty }) {
  return (
    <article className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-50 sm:text-lg">
              {restaurant.name}
            </h3>
            {restaurant.isPureVeg && (
              <span className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                Pure Veg
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-400">{restaurant.cuisine}</p>
        </div>

        <div className="flex items-center gap-2 text-xs tabular-nums">
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1 font-bold text-emerald-300">
            <Star className="h-3.5 w-3.5 fill-emerald-300" />
            {restaurant.rating}
          </span>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400 tabular-nums">
        <span>Min order: ₹{restaurant.minOrder}</span>
        <span>Delivery fee: ₹{restaurant.deliveryFee}</span>
        <span>Order {restaurant.cutoffMinutes}m before arrival</span>
      </div>

      {restaurant.menu.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
          No items match the current filter.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {restaurant.menu.map((item) => {
            const qty = cartItemsMap.get(item.id)?.qty || 0;
            return (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#0B1120]/70 p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <VegIndicator isVeg={item.isVeg} />
                    <span className="font-semibold text-slate-100">{item.name}</span>
                    {item.tag && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        {item.tag}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {item.description}
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-slate-100 tabular-nums">
                    ₹{item.price}
                  </p>
                </div>

                <div className="shrink-0">
                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => onUpdateQty(restaurant, item, 1)}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-amber-500/50 bg-amber-500/15 px-3.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  ) : (
                    <div className="inline-flex min-h-[40px] items-center rounded-xl border border-amber-500 bg-amber-500 text-slate-950">
                      <button
                        type="button"
                        aria-label={`Remove one ${item.name}`}
                        onClick={() => onUpdateQty(restaurant, item, qty - 1)}
                        className="px-2.5 py-2 hover:bg-amber-400 rounded-l-xl"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[24px] text-center text-xs font-extrabold tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Add one ${item.name}`}
                        onClick={() => onUpdateQty(restaurant, item, qty + 1)}
                        className="px-2.5 py-2 hover:bg-amber-400 rounded-r-xl"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}

export function FoodEmptyIcon() {
  return <UtensilsCrossed className="h-6 w-6" />;
}
