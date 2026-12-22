(() => {
  const $ = (id) => document.getElementById(id);

  // --- Welcome video ---
  // Browsers only allow autoplay without sound, so it starts muted with captions
  // and a "Play With Sound" button that restarts it from the beginning.
  const video = $('welcomeVideo');
  const playBtn = $('playBtn');
  const soundBtn = $('soundBtn');
  const endcard = $('endcard');
  const captions = video.textTracks[0];

  video.controls = false;
  playBtn.hidden = false;

  const playWithSound = () => {
    video.muted = false;
    captions.mode = 'hidden';
    video.currentTime = 0;
    playBtn.hidden = soundBtn.hidden = endcard.hidden = true;
    video.controls = true;
    video.play().catch(() => {}); // native controls remain if playback is refused
    video.focus();
  };
  [playBtn, soundBtn, $('replayBtn')].forEach((btn) => btn.addEventListener('click', playWithSound));

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.muted = true;
    video.play().then(() => {
      if (!video.muted) return; // visitor already pressed play
      captions.mode = 'showing';
      playBtn.hidden = true;
      soundBtn.hidden = false;
      video.controls = true;
    }).catch(() => {}); // autoplay refused (e.g. low power mode): the play button stays
  }

  video.addEventListener('volumechange', () => { if (!video.muted) soundBtn.hidden = true; });
  video.addEventListener('play', () => { endcard.hidden = true; });
  video.addEventListener('ended', () => {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (document.fullscreenElement || document.webkitFullscreenElement) exit.call(document);
    if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen(); // iPhone
    video.controls = false;
    soundBtn.hidden = true;
    endcard.hidden = false;
  });

  // --- Booking dialog ---
  const dialog = $('bookDialog');
  const form = $('bookForm');
  const submitBtn = $('submitBtn');
  const error = $('formError');
  const submitText = submitBtn.textContent;

  document.querySelectorAll('.js-book').forEach((btn) => btn.addEventListener('click', () => {
    video.pause();
    if (btn.dataset.focus) $('focus').value = btn.dataset.focus;
    $('formView').hidden = false;
    $('successView').hidden = true;
    dialog.showModal();
    $('firstName').focus();
  }));
  $('closeDialog').addEventListener('click', () => dialog.close());
  $('doneBtn').addEventListener('click', () => dialog.close());
  // Close on a backdrop press only, not when a text selection is dragged out of the form
  dialog.addEventListener('mousedown', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    try {
      const res = await fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
      });
      const data = await res.json();
      if (!res.ok || String(data.success) !== 'true') throw new Error(data.message || res.status);
      form.reset();
      $('formView').hidden = true;
      $('successView').hidden = false;
      $('successView').focus();
    } catch (err) {
      console.warn('Booking request failed:', err);
      error.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = submitText;
    }
  });

  // --- Phone-only booking bar, shown once the hero button is out of view ---
  new IntersectionObserver(([entry]) => {
    $('mobileBar').classList.toggle('show', !entry.isIntersecting);
  }).observe(document.querySelector('.hero .js-book'));
})();
