import { useEffect, useState } from 'react';

/**
 * 延迟取值：值稳定 delay 毫秒后才返回。
 * 用来把输入框的每次按键收敛成一次请求，避免边打字边发查询。
 */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
