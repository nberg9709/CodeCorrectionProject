const themeButton = document.getElementById('themeButton');
const currentTheme = localStorage.getItem('localDriveTheme') || 'default';

function updateThemeButtonIcon() {
  const isDark = document.body.classList.contains('theme-dark');
  themeButton.textContent = isDark ? '🌙' : '☀️';
}

if (currentTheme === 'dark') {
  document.body.classList.add('theme-dark');
}

if (themeButton) {
  updateThemeButtonIcon();
  
  themeButton.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('theme-dark');
    localStorage.setItem('localDriveTheme', isDark ? 'dark' : 'default');
    updateThemeButtonIcon();
  });
}
