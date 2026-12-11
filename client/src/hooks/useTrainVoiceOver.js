import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/apiClient';
import {
  buildSummaryAnnouncement,
  buildTrainAnnouncement,
  isSpeechSupported,
  speakQueue,
  stopVoiceOver,
} from '../utils/trainVoiceOver';

export function useTrainVoiceOver(initialLang = 'en-IN') {
  const [langCode, setLangCode] = useState(initialLang);
  const [speed, setSpeed] = useState(1);
  const [isSpeakingAll, setIsSpeakingAll] = useState(false);
  const [speakingTrainNumber, setSpeakingTrainNumber] = useState(null);
  const [liveScript, setLiveScript] = useState('');
  const [fallbackLangUsed, setFallbackLangUsed] = useState('');
  const cancelRef = useRef(null);

  const speechReady = isSpeechSupported();

  useEffect(() => {
    if (speechReady) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      if (cancelRef.current) cancelRef.current();
      stopVoiceOver();
    };
  }, [speechReady]);

  const stop = useCallback(() => {
    if (cancelRef.current) {
      cancelRef.current();
      cancelRef.current = null;
    }
    stopVoiceOver();
    setIsSpeakingAll(false);
    setSpeakingTrainNumber(null);
    setLiveScript('');
  }, []);

  const changeLang = useCallback(
    (newLang) => {
      stop();
      setLangCode(newLang);
      setFallbackLangUsed('');
    },
    [stop]
  );

  const speakSingleTrain = useCallback(
    (train) => {
      if (!train) return;
      if (speakingTrainNumber === train.trainNumber && !isSpeakingAll) {
        stop();
        return;
      }

      stop();
      const text = buildTrainAnnouncement(train, langCode);
      setSpeakingTrainNumber(train.trainNumber);
      setLiveScript(text);

      apiRequest('/api/monetization/usage', {
        method: 'POST',
        body: JSON.stringify({ eventType: 'VOICE_PLAY', label: `${langCode} · ${train.trainNumber}` }),
      }).catch(() => {});

      if (!speechReady) {
        setFallbackLangUsed('Text preview active (browser audio unavailable)');
        return;
      }

      cancelRef.current = speakQueue([{ trainNumber: train.trainNumber, text }], langCode, {
        rate: speed,
        onFallbackInfo: (fallback) => setFallbackLangUsed(fallback),
        onComplete: () => {
          setSpeakingTrainNumber(null);
        },
      });
    },
    [isSpeakingAll, langCode, speakingTrainNumber, speechReady, speed, stop]
  );

  const toggleSpeakAll = useCallback(
    (trains = [], locationLabel = 'Found Trains') => {
      if (isSpeakingAll || speakingTrainNumber) {
        stop();
        return;
      }
      if (!trains.length) return;

      const topTrains = trains.slice(0, 5);
      const queue = [
        {
          trainNumber: null,
          text: buildSummaryAnnouncement(trains.length, locationLabel, langCode),
        },
        ...topTrains.map((train) => ({
          trainNumber: train.trainNumber,
          text: buildTrainAnnouncement(train, langCode),
        })),
      ];

      setIsSpeakingAll(true);
      setLiveScript(queue[0].text);

      apiRequest('/api/monetization/usage', {
        method: 'POST',
        body: JSON.stringify({ eventType: 'VOICE_PLAY', label: `${langCode} · ${locationLabel}` }),
      }).catch(() => {});

      if (!speechReady) {
        setFallbackLangUsed('Text preview active (browser audio unavailable)');
        return;
      }

      cancelRef.current = speakQueue(queue, langCode, {
        rate: speed,
        onFallbackInfo: (fallback) => setFallbackLangUsed(fallback),
        onItemStart: (item) => {
          setLiveScript(item.text);
          setSpeakingTrainNumber(item.trainNumber || null);
        },
        onComplete: () => {
          setIsSpeakingAll(false);
          setSpeakingTrainNumber(null);
        },
      });
    },
    [isSpeakingAll, langCode, speakingTrainNumber, speechReady, speed, stop]
  );

  return {
    langCode,
    speed,
    setSpeed,
    isSpeakingAll,
    speakingTrainNumber,
    isActive: isSpeakingAll || Boolean(speakingTrainNumber),
    liveScript,
    fallbackLangUsed,
    changeLang,
    speakSingleTrain,
    toggleSpeakAll,
    stop,
  };
}
