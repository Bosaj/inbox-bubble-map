// Apply the saved theme before the first paint, so the page doesn't flash.
try {
  var t = localStorage.getItem('ibm:theme')
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t
} catch (e) {
  /* storage blocked */
}
