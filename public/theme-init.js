try {
  if (localStorage.getItem('ss-theme') === 'night') {
    document.documentElement.dataset.theme = 'night'
  }
} catch {}
