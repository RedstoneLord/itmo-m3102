// The few words the pack says by itself: button states, hints, accessible names. The nearest lang attribute picks
// the language, English is the fallback. Add a language here; a single word is easier to pass as an option.
const all = {
  en: {
    busy:'Working', done:'Done', error:'Failed', hold:'Hold', confirm:' to confirm',
    copying:'Copying', copied:'Copied', notCopied:'Could not copy',
    ask:'Search or run', find:'Search', nothing:'Nothing found', notices:'Notifications',
    shade:'Saturation and brightness', hue:'Hue', saturation:'Saturation', brightness:'brightness'
  },
  ru: {
    busy:'Выполняется', done:'Готово', error:'Не удалось', hold:'Удерживайте', confirm:', чтобы подтвердить',
    copying:'Копирую', copied:'Скопировано', notCopied:'Не скопировалось',
    ask:'Найти или сделать', find:'Найти', nothing:'Ничего не нашлось', notices:'Уведомления',
    shade:'Насыщенность и яркость', hue:'Цветовой тон', saturation:'Насыщенность', brightness:'яркость'
  }
}
/** @param {Element} el @returns {typeof all.en} */
export function words(el) {
  const lang = /** @type {HTMLElement|null} */ (el.closest?.('[lang]'))?.lang || el.ownerDocument?.documentElement.lang || 'en'
  return all[lang.slice(0, 2).toLowerCase()] ?? all.en
}
