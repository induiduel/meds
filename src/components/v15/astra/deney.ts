// Yeni tasarım varsayılandır. Klasik görünüm isteği yalnız bu sekmede saklanır.
function astraEtkin() {
  if (typeof document === 'undefined') return false;
  const secim = new URLSearchParams(location.search).get('astra');
  const key = 'medsor:astra:klasik';
  try {
    if (secim === '0') sessionStorage.setItem(key, '1');
    if (secim === '1') sessionStorage.removeItem(key);
    return sessionStorage.getItem(key) !== '1';
  } catch {
    return secim !== '0';
  }
}

export const deney = astraEtkin();
if (deney) document.documentElement.dataset.astra = 'on';
