// The listening room never instantiates the level manager or reads a player save.
if (import.meta.env.DEV && new URLSearchParams(location.search).get('audioPreview') === '1') {
  void import('./audio/preview')
} else {
  void import('./main')
}
