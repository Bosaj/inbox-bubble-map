// Guide, privacy, terms and error page: pick the language before the first paint.
// The address decides (#fr, #fr-contact, ?lang=fr), then the language chosen in the app, then the browser's.
;(function () {
  var known = { en: 1, fr: 1, ar: 1 }
  var lang = (/^#(en|fr|ar)(-|$)/.exec(location.hash) || [])[1] || new URLSearchParams(location.search).get('lang')
  try {
    if (!known[lang]) lang = localStorage.getItem('ibm:lang')
  } catch (e) {
    /* storage blocked */
  }
  if (!known[lang]) lang = (navigator.language || 'en').slice(0, 2)
  if (!known[lang]) lang = 'en'
  var root = document.documentElement
  root.dataset.lang = root.lang = lang
  root.dir = lang === 'ar' ? 'rtl' : 'ltr'
})()
