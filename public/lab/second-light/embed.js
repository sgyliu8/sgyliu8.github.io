// Embed mode: ?embed=game shows only the game, ?embed=model only the model comparison,
// for use inside another page's frame. Runs before first paint so the header never flashes.
(() => {
  const mode = new URLSearchParams(location.search).get('embed')
  if (mode === 'game' || mode === 'model') document.documentElement.dataset.embed = mode
})()
