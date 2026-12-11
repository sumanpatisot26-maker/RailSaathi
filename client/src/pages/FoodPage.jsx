import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Receipt,
  ShoppingBag,
  TrainFront,
  UtensilsCrossed,
} from 'lucide-react';
import { apiRequest } from '../api/apiClient';
import { DemoBadge } from '../components/ui/DemoBadge';
import { EmptyState, ErrorState, LoadingCard } from '../components/ui/StateViews';
import { RestaurantMenuCard } from '../components/food/RestaurantMenuCard';
import { CartCheckoutSheet } from '../components/food/CartCheckoutSheet';

export function FoodPage() {
  const [searchParams] = useSearchParams();

  const initialTrain = searchParams.get('trainNumber') || '';
  const [trainNumber, setTrainNumber] = useState(initialTrain);
  const [pnr, setPnr] = useState(searchParams.get('pnr') || '');
  const [coach, setCoach] = useState(searchParams.get('coach') || 'A2');
  const [seatNumber, setSeatNumber] = useState(searchParams.get('seat') || '21');

  const [stations, setStations] = useState([]);
  const [trainTitle, setTrainTitle] = useState('');
  const [selectedStation, setSelectedStation] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  const [restaurants, setRestaurants] = useState([]);
  const [stationsLoading, setStationsLoading] = useState(true);
  const [menuLoading, setMenuLoading] = useState(false);
  const [error, setError] = useState(null);

  const [cart, setCart] = useState(null);
  const [paymentMode, setPaymentMode] = useState('SIMULATED_UPI');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [pastOrders, setPastOrders] = useState([]);

  const loadStations = useCallback(async (trainNum) => {
    setStationsLoading(true);
    setError(null);
    try {
      const qs = trainNum ? `?trainNumber=${encodeURIComponent(trainNum)}` : '';
      const data = await apiRequest(`/api/food/stations${qs}`);
      setStations(data.stations || []);
      setTrainTitle(data.trainName || '');
      if (data.stations?.length > 0) {
        setSelectedStation((prev) =>
          data.stations.some((s) => s.code === prev) ? prev : data.stations[0].code
        );
      } else {
        setSelectedStation('');
      }
    } catch (err) {
      setError(err);
    } finally {
      setStationsLoading(false);
    }
  }, []);

  const loadRestaurants = useCallback(async (stationCode, veg) => {
    if (!stationCode) {
      setRestaurants([]);
      return;
    }
    setMenuLoading(true);
    setError(null);
    try {
      const data = await apiRequest(
        `/api/food/stations/${encodeURIComponent(stationCode)}/restaurants?vegOnly=${veg}`
      );
      setRestaurants(data.restaurants || []);
    } catch (err) {
      setError(err);
    } finally {
      setMenuLoading(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    try {
      const data = await apiRequest('/api/food/orders');
      setPastOrders(data.orders || []);
    } catch {
      // Non-blocking order history fetch
    }
  }, []);

  useEffect(() => {
    loadStations(initialTrain);
    loadOrders();
  }, [initialTrain, loadStations, loadOrders]);

  useEffect(() => {
    if (selectedStation) {
      loadRestaurants(selectedStation, vegOnly);
    }
  }, [selectedStation, vegOnly, loadRestaurants]);

  const cartItemsMap = useMemo(() => {
    const map = new Map();
    if (cart?.items) {
      for (const item of cart.items) {
        map.set(item.itemId, item);
      }
    }
    return map;
  }, [cart]);

  function handleUpdateQty(restaurant, menuItem, nextQty) {
    setConfirmedOrder(null);
    setSubmitError('');

    const stationObj = stations.find((s) => s.code === restaurant.stationCode);

    setCart((prev) => {
      const switchingRestaurant = prev && prev.restaurant.id !== restaurant.id;
      const baseItems = switchingRestaurant ? [] : [...(prev?.items || [])];
      const existingIdx = baseItems.findIndex((i) => i.itemId === menuItem.id);

      if (nextQty <= 0) {
        if (existingIdx >= 0) baseItems.splice(existingIdx, 1);
      } else if (existingIdx >= 0) {
        baseItems[existingIdx] = { ...baseItems[existingIdx], qty: nextQty };
      } else {
        baseItems.push({
          itemId: menuItem.id,
          name: menuItem.name,
          qty: nextQty,
          unitPrice: menuItem.price,
        });
      }

      if (baseItems.length === 0) return null;

      return {
        stationCode: restaurant.stationCode,
        stationName: stationObj?.name || restaurant.stationCode,
        restaurant,
        items: baseItems,
      };
    });
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    if (!cart) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await apiRequest('/api/food/orders', {
        method: 'POST',
        body: JSON.stringify({
          pnr,
          trainNumber,
          stationCode: cart.stationCode,
          coach,
          seatNumber,
          restaurantId: cart.restaurant.id,
          items: cart.items.map((i) => ({ itemId: i.itemId, qty: i.qty })),
          paymentMode,
        }),
      });
      setConfirmedOrder(res.order);
      setCart(null);
      loadOrders();
    } catch (err) {
      setSubmitError(err.message || 'Could not place food order.');
    } finally {
      setSubmitting(false);
    }
  }

  const totalCartItems = cart?.items.reduce((sum, i) => sum + i.qty, 0) || 0;
  const totalCartCost = cart
    ? cart.items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0) +
      cart.restaurant.deliveryFee
    : 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-amber-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <DemoBadge />
      </div>

      <section className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold text-slate-50">
              Order Food to Your Seat
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              {trainTitle
                ? `Upcoming food stations for ${trainNumber} · ${trainTitle}`
                : 'Choose an upcoming station to browse restaurants and order to your coach.'}
            </p>
            {trainNumber && (
              <button
                type="button"
                onClick={() => {
                  setTrainNumber('');
                  loadStations('');
                }}
                className="mt-3 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                Show All Stations
              </button>
            )}
          </div>
          <img
            src="/images/customer-dining.jpg"
            alt="Train passenger enjoying hot meal at window seat"
            loading="lazy"
            className="hidden h-24 w-40 shrink-0 rounded-xl border border-slate-700 object-cover sm:block"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-amber-400" />
            Upcoming Station
          </span>
          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-bold transition ${
              vegOnly
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                : 'border-slate-700 bg-[#0B1120] text-slate-300'
            }`}
          >
            {vegOnly ? '✓ Pure Veg Only' : 'Pure Veg Filter'}
          </button>
        </div>

        {stationsLoading ? (
          <div className="mt-3">
            <LoadingCard lines={2} />
          </div>
        ) : (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {stations.map((station) => {
              const active = selectedStation === station.code;
              return (
                <button
                  key={station.code}
                  type="button"
                  onClick={() => setSelectedStation(station.code)}
                  className={`shrink-0 rounded-xl border px-3.5 py-2 text-left transition ${
                    active
                      ? 'border-amber-400 bg-amber-500 text-slate-950'
                      : 'border-slate-700 bg-[#0B1120] text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <span className="block text-sm font-extrabold">
                    {station.name} ({station.code})
                  </span>
                  <span
                    className={`block text-[11px] tabular-nums ${
                      active ? 'text-slate-900 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {station.expectedArrival
                      ? `ETA ${station.expectedArrival} · ${station.haltMinutes}m halt`
                      : `${station.restaurantCount} partner`}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {confirmedOrder && (
        <section className="rounded-2xl border border-emerald-500/45 bg-emerald-950/30 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-emerald-200">
                  Order Confirmed · {confirmedOrder.orderCode}
                </h2>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                  {confirmedOrder.paymentStatus === 'SIMULATED_PAID'
                    ? 'Simulated Paid'
                    : 'Cash on Delivery'}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-200">
                {confirmedOrder.restaurantName} will deliver to{' '}
                <strong>
                  Coach {confirmedOrder.coach}, Seat {confirmedOrder.seatNumber}
                </strong>{' '}
                at <strong>{confirmedOrder.stationName}</strong> ({confirmedOrder.stationCode}).
              </p>
              <p className="mt-1 text-xs text-slate-400 tabular-nums">
                Total: ₹{confirmedOrder.totalAmount} · {confirmedOrder.items.length} item(s)
              </p>
            </div>
          </div>
        </section>
      )}

      {error && (
        <ErrorState
          code={error.code}
          status={error.status}
          endpoint={error.endpoint}
          detail={error.detail}
          message={error.message}
          onRetry={() => loadRestaurants(selectedStation, vegOnly)}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        <div className="space-y-4">
          {menuLoading && <LoadingCard lines={5} />}

          {!menuLoading && !error && restaurants.length === 0 && (
            <EmptyState
              icon={UtensilsCrossed}
              title="No restaurants match"
              description="Try turning off Pure Veg filter or selecting another upcoming station."
            />
          )}

          {!menuLoading && !error && restaurants.length > 0 && (
            <div className="space-y-4">
              {restaurants.map((rest) => (
                <RestaurantMenuCard
                  key={rest.id}
                  restaurant={rest}
                  cartItemsMap={cartItemsMap}
                  onUpdateQty={handleUpdateQty}
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:sticky lg:top-6">
          <CartCheckoutSheet
            cart={cart}
            coach={coach}
            setCoach={setCoach}
            seatNumber={seatNumber}
            setSeatNumber={setSeatNumber}
            trainNumber={trainNumber}
            setTrainNumber={setTrainNumber}
            pnr={pnr}
            setPnr={setPnr}
            paymentMode={paymentMode}
            setPaymentMode={setPaymentMode}
            submitting={submitting}
            submitError={submitError}
            onClearCart={() => setCart(null)}
            onPlaceOrder={handlePlaceOrder}
          />

          {!cart && (
            <div className="hidden lg:block rounded-2xl border border-dashed border-slate-800 bg-[#131C31]/50 p-6 text-center">
              <ShoppingBag className="mx-auto h-7 w-7 text-slate-500" />
              <p className="mt-2 text-sm font-semibold text-slate-200">
                Your seat delivery cart is empty
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Add items from a restaurant on the left to review totals and choose coach &amp;
                seat delivery.
              </p>
            </div>
          )}

          {pastOrders.length > 0 && (
            <section className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <Receipt className="h-4 w-4 text-amber-400" />
                Recent Seat Orders ({pastOrders.length})
              </h3>
              <div className="mt-3 space-y-2.5">
                {pastOrders.map((ord) => (
                  <div
                    key={ord.orderCode}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0B1120]/70 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-100 tabular-nums">
                        {ord.orderCode} · {ord.restaurantName}
                      </p>
                      <p className="mt-0.5 text-slate-400 tabular-nums">
                        <TrainFront className="mr-1 inline h-3 w-3" />
                        {ord.stationName} ({ord.stationCode}) · Coach {ord.coach}, Seat{' '}
                        {ord.seatNumber}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-bold text-amber-300">₹{ord.totalAmount}</p>
                      <p className="text-[11px] text-emerald-300">{ord.orderStatus}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {totalCartItems > 0 && (
        <a
          href="#food-cart-checkout"
          className="fixed bottom-20 left-4 right-4 z-20 mx-auto flex max-w-md items-center justify-between rounded-2xl border border-amber-400 bg-amber-500 px-4 py-3 text-slate-950 shadow-xl md:bottom-5 lg:hidden"
        >
          <span className="flex items-center gap-2 text-sm font-extrabold tabular-nums">
            <ShoppingBag className="h-4 w-4" />
            {totalCartItems} item{totalCartItems > 1 ? 's' : ''} · ₹{totalCartCost}
          </span>
          <span className="text-xs font-extrabold uppercase tracking-wider">
            Checkout ↓
          </span>
        </a>
      )}
    </div>
  );
}
