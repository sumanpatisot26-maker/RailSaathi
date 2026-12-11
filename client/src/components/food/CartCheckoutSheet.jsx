import { CheckCircle2, CreditCard, ShoppingBag, Trash2 } from 'lucide-react';

const PAYMENT_OPTIONS = [
  { id: 'SIMULATED_UPI', label: 'Simulated UPI', hint: 'Instant demo payment' },
  { id: 'SIMULATED_CARD', label: 'Simulated Card', hint: 'Demo card flow' },
  { id: 'COD', label: 'Cash on Delivery', hint: 'Pay at seat' },
];

export function CartCheckoutSheet({
  cart,
  coach,
  setCoach,
  seatNumber,
  setSeatNumber,
  trainNumber,
  setTrainNumber,
  pnr,
  setPnr,
  paymentMode,
  setPaymentMode,
  submitting,
  submitError,
  onClearCart,
  onPlaceOrder,
}) {
  if (!cart || cart.items.length === 0) return null;

  const subtotal = cart.items.reduce(
    (sum, item) => sum + item.unitPrice * item.qty,
    0
  );
  const deliveryFee = cart.restaurant.deliveryFee;
  const totalAmount = subtotal + deliveryFee;
  const belowMin = subtotal < cart.restaurant.minOrder;

  return (
    <section
      id="food-cart-checkout"
      className="rounded-2xl border border-amber-500/40 bg-[#131C31] p-5 shadow-lg shadow-black/30"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <p className="flex items-center gap-2 text-base font-bold text-slate-50">
            <ShoppingBag className="h-4 w-4 text-amber-400" />
            Your Cart · {cart.restaurant.name}
          </p>
          <p className="text-xs text-slate-400">
            Delivering at {cart.stationName} ({cart.stationCode})
          </p>
        </div>
        <button
          type="button"
          onClick={onClearCart}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-300"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear cart
        </button>
      </div>

      <ul className="mt-3 space-y-2">
        {cart.items.map((item) => (
          <li
            key={item.itemId}
            className="flex items-center justify-between text-sm text-slate-200 tabular-nums"
          >
            <span>
              {item.qty} × {item.name}
            </span>
            <span className="font-semibold">₹{item.unitPrice * item.qty}</span>
          </li>
        ))}
      </ul>

      <div className="mt-3 space-y-1 border-t border-slate-800 pt-3 text-xs text-slate-300 tabular-nums">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>₹{subtotal}</span>
        </div>
        <div className="flex justify-between">
          <span>Station delivery fee</span>
          <span>₹{deliveryFee}</span>
        </div>
        <div className="flex justify-between pt-1 text-base font-extrabold text-amber-300">
          <span>Total</span>
          <span>₹{totalAmount}</span>
        </div>
      </div>

      {belowMin && (
        <p className="mt-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200">
          Add ₹{cart.restaurant.minOrder - subtotal} more to meet the minimum order of ₹
          {cart.restaurant.minOrder}.
        </p>
      )}

      <form onSubmit={onPlaceOrder} className="mt-4 space-y-3 border-t border-slate-800 pt-4">
        <h4 className="text-sm font-bold text-slate-100">Coach &amp; Seat Delivery Details</h4>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="food-coach" className="mb-1 block text-xs text-slate-400">
              Coach *
            </label>
            <input
              id="food-coach"
              type="text"
              required
              maxLength={4}
              value={coach}
              onChange={(e) => setCoach(e.target.value.toUpperCase())}
              placeholder="e.g. A2"
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm font-bold text-slate-100 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="food-seat" className="mb-1 block text-xs text-slate-400">
              Seat / Berth *
            </label>
            <input
              id="food-seat"
              type="text"
              required
              maxLength={3}
              value={seatNumber}
              onChange={(e) => setSeatNumber(e.target.value.replace(/\D/g, '').slice(0, 3))}
              placeholder="e.g. 21"
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm font-bold text-slate-100 focus:border-amber-400 focus:outline-none tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="food-train" className="mb-1 block text-xs text-slate-400">
              Train No.
            </label>
            <input
              id="food-train"
              type="text"
              maxLength={5}
              value={trainNumber}
              onChange={(e) => setTrainNumber(e.target.value.replace(/\D/g, '').slice(0, 5))}
              placeholder="12952"
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100 focus:border-amber-400 focus:outline-none tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="food-pnr" className="mb-1 block text-xs text-slate-400">
              PNR (Optional)
            </label>
            <input
              id="food-pnr"
              type="text"
              maxLength={10}
              value={pnr}
              onChange={(e) => setPnr(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit"
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 text-sm font-semibold text-slate-100 focus:border-amber-400 focus:outline-none tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <CreditCard className="h-3.5 w-3.5 text-amber-400" />
            Payment Method (Simulated — no real charge)
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {PAYMENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPaymentMode(opt.id)}
                className={`rounded-xl border p-2.5 text-left transition ${
                  paymentMode === opt.id
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-500'
                }`}
              >
                <span className="block text-xs font-bold">{opt.label}</span>
                <span className="block text-[11px] text-slate-400">{opt.hint}</span>
              </button>
            ))}
          </div>
        </div>

        {submitError && (
          <p className="text-xs font-semibold text-rose-400" role="alert">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || belowMin}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-extrabold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" />
          {submitting
            ? 'Placing Order...'
            : `Confirm Seat Delivery · ₹${totalAmount} (Demo)`}
        </button>
      </form>
    </section>
  );
}
