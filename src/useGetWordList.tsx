import { useEffect, useRef, useState } from "react";

const defaultWords = [
  "apple",
  "banana",
  "cherry",
  "grapes",
  "orange",
  "peanut",
  "tomato",
  "butter",
  "cheese",
  "potato",
  "carrot",
  "pepper",
  "muffin",
  "cookie",
  "donuts",
  "coffee",
  "butter",
  "bottle",
  "pencil",
  "marker",
  "laptop",
  "tablet",
  "mobile",
  "window",
  "mirror",
  "guitar",
  "violin",
  "drums",
  "pillow",
  "cushion",
  "tissue",
  "basket",
  "hanger",
  "jacket",
  "sweater",
  "button",
  "breeze",
  "forest",
  "garden",
  "rocket",
  "planet",
  "cosmos",
  "galaxy",
  "shadow",
  "tunnel",
  "bridge",
  "castle",
  "island",
  "frozen",
  "sunset",
  "desert",
  "coffin",
  "turkey",
  "butter",
  "pencil",
  "cloudy",
  "friend",
  "school",
  "pocket",
  "singer",
  "artist",
  "dancer",
  "writer",
  "reader",
  "farmer",
  "hunter",
  "driver",
  "doctor",
  "lawyer",
  "baker",
  "sailor",
  "hammer",
  "socket",
  "branch",
  "silver",
  "gadget",
  "sponge",
  "anchor",
  "ladder",
  "helmet",
  "ribbon",
  "flames",
  "danger",
  "muscle",
  "shadow",
  "wallet",
  "pebble",
  "marble",
  "candle",
  "jungle",
  "desert",
  "winter",
  "summer",
  "spring",
  "autumn",
  "melody",
  "garden",
  "church",
  "theory",
  "saddle",
];

const CACHE_TTL_MS = 10 * 60 * 1000;

const cleanWords = (words: string[]): string[] => words.map((word) => word.trim()).filter((word) => word.length > 0);

const parseWordList = (text: string): string[] => cleanWords(text.split(","));

const cacheKey = (url: string) => `wg_wordlist:${url}`;

const readCachedWordList = (url: string): string[] | null => {
  try {
    const raw = sessionStorage.getItem(cacheKey(url));
    if (!raw) return null;

    const cached = JSON.parse(raw) as { fetchedAt: number; words: string[] };

    if (!Array.isArray(cached.words)) return null;
    if (Date.now() - cached.fetchedAt > CACHE_TTL_MS) return null;

    const words = cleanWords(cached.words);
    return words.length > 0 ? words : null;
  } catch {
    return null;
  }
};

const writeCachedWordList = (url: string, words: string[]) => {
  try {
    sessionStorage.setItem(cacheKey(url), JSON.stringify({ fetchedAt: Date.now(), words }));
  } catch {
    // Do nothing
  }
};

export const useGetWordList = () => {
  const urlParams = new URLSearchParams(window.location.search);

  const WORD_LIST = urlParams.get("wordlist") ? decodeURIComponent(urlParams.get("wordlist")!) : null;
  const WORD_LIST_URL = urlParams.get("wordlisturl") ? decodeURIComponent(urlParams.get("wordlisturl")!) : null;

  const [wordList, setWordList] = useState<string[]>();
  const [initialized, setInitialized] = useState<boolean>(false);
  const [refetch, setRefetch] = useState<number>(0);
  const retryTimerRef = useRef<number | null>(null);

  useEffect(() => {
    (async () => {
      if (initialized) return;

      if (!WORD_LIST && !WORD_LIST_URL) setWordList(defaultWords);
      if (WORD_LIST) return setWordList(parseWordList(WORD_LIST));
      if (!WORD_LIST_URL) return setWordList(defaultWords);

      if (refetch === 0) {
        const cachedWords = readCachedWordList(WORD_LIST_URL);

        if (cachedWords) {
          setInitialized(true);
          return setWordList(cachedWords);
        }
      }

      const REQUEST = await fetch("https://jere.io/proxy/api/fetch?url=" + WORD_LIST_URL);
      const wordListText = await REQUEST.text();

      if (wordListText === "{}") {
        retryTimerRef.current = window.setTimeout(() => {
          console.log("Refetching word guesser list...");
          setRefetch((old) => old + 1);
        }, 3000);

        return;
      }

      const words = parseWordList(wordListText);

      writeCachedWordList(WORD_LIST_URL, words);
      setInitialized(true);
      setWordList(words);
    })();

    return () => {
      if (retryTimerRef.current === null) return;

      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    };
  }, [refetch]);

  return wordList;
};
