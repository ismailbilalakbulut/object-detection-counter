import { useEffect, useState } from "react";

/**
 * Bir değeri geciktirerek yansıtır. Slider gibi hızlı değişen girdilerde
 * her harekette değil, kullanıcı durduktan `delay` ms sonra istek atmak için.
 *
 * @param {*} value İzlenen değer
 * @param {number} delay Gecikme (ms)
 */
export function useDebouncedValue(value, delay) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
