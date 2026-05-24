document.addEventListener('DOMContentLoaded', () => {
  const videoCards = document.querySelectorAll('.video-preview-container');

  videoCards.forEach(container => {
    const video = container.querySelector('.video-preview');
    const button = container.querySelector('.video-overlay');
    const icon = container.querySelector('.video-sound-icon');

    if (!video || !button || !icon) return;

    const updateIcon = () => {
      icon.textContent = video.muted ? '🔇' : '🔊';
    };

    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.autoplay = true;
    video.preload = 'metadata';
    video.play().catch(() => {});

    const toggleSound = () => {
      video.muted = !video.muted;
      if (video.paused) {
        video.play().catch(() => {});
      }
      updateIcon();
    };

    button.addEventListener('click', event => {
      event.preventDefault();
      toggleSound();
    });

    video.addEventListener('click', toggleSound);
    updateIcon();
  });
});
