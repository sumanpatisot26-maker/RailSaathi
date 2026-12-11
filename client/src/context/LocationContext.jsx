import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');

  const requestPosition = useCallback((onSuccess) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationMessage(
        'Geolocation is not supported on this device/browser.'
      );
      return;
    }

    setLocating(true);
    setLocationMessage('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setCoords(nextCoords);
        setLocationEnabled(true);
        setLocating(false);
        setLocationMessage('Live location active — showing nearby places only.');
        if (onSuccess) onSuccess(nextCoords);
      },
      (geoErr) => {
        setLocating(false);
        setLocationEnabled(false);
        if (geoErr?.code === 1) {
          setLocationMessage(
            'Location permission denied on this device. Allow location access or search manually.'
          );
        } else {
          setLocationMessage(
            'Unable to fetch GPS signal right now. Search any city or state manually.'
          );
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  }, []);

  // Automatically enable nearby mode on phones/devices where permission is already granted
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;
    let active = true;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (active && status.state === 'granted') {
          requestPosition();
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [requestPosition]);

  const turnOnLocation = useCallback(
    (onSuccess) => {
      requestPosition(onSuccess);
    },
    [requestPosition]
  );

  const turnOffLocation = useCallback(() => {
    setLocationEnabled(false);
    setCoords(null);
    setLocationMessage('Location turned off. Showing all places.');
  }, []);

  return (
    <LocationContext.Provider
      value={{
        locationEnabled,
        coords,
        locating,
        locationMessage,
        turnOnLocation,
        turnOffLocation,
        setLocationMessage,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useDeviceLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useDeviceLocation must be used inside LocationProvider');
  }
  return ctx;
}
