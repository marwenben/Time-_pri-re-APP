// ═══════════════════════════════════════════════════════════════════
// SETTINGS.JS - VERSION FONCTIONNELLE
// ═══════════════════════════════════════════════════════════════════

console.log('⚙️ settings.js chargé!');

// Variables globales
let notificationsEnabled = false;
let adhanEnabled = false;
let selectedAdhan = 'adhan1.mp3';
let adhanVolume = 80;
let notifDelay = 0;
let adhanAudio = null;
let deferredPrompt = null;

// Initialisation au chargement du DOM
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Init settings...');
    loadSettings();
    initNotifications();
    initAdhan();
    initHadithSearch();
    initPWA();
    setInterval(checkPrayerNotifications, 60000);
    console.log('✅ Settings initialisé!');
});

// Charger paramètres
function loadSettings() {
    notificationsEnabled = localStorage.getItem('notifications') === 'true';
    adhanEnabled = localStorage.getItem('adhan') === 'true';
    selectedAdhan = localStorage.getItem('selectedAdhan') || 'adhan1.mp3';
    adhanVolume = parseInt(localStorage.getItem('volume') || '80');
    notifDelay = parseInt(localStorage.getItem('notifDelay') || '0');
}

// NOTIFICATIONS
function initNotifications() {
    const toggle = document.getElementById('notifications-toggle');
    const status = document.getElementById('notification-status');
    const delaySelect = document.getElementById('notification-delay');
    
    if (!toggle) return;
    
    toggle.checked = notificationsEnabled;
    if (status) status.textContent = notificationsEnabled ? '✅ Activé' : '⭕ Désactivé';
    if (delaySelect) delaySelect.value = notifDelay;
    
    toggle.addEventListener('change', async function() {
        if (this.checked) {
            if ('Notification' in window) {
                const permission = await Notification.requestPermission();
                if (permission === 'granted') {
                    notificationsEnabled = true;
                    localStorage.setItem('notifications', 'true');
                    if (status) {
                        status.textContent = '✅ Activé';
                        status.style.color = '#4ade80';
                    }
                    new Notification('✅ Notifications activées!', {
                        body: 'Vous recevrez une notification pour chaque prière.',
                        icon: 'icon-192.png'
                    });
                } else {
                    this.checked = false;
                    if (status) status.textContent = '❌ Refusé';
                }
            }
        } else {
            notificationsEnabled = false;
            localStorage.setItem('notifications', 'false');
            if (status) {
                status.textContent = '⭕ Désactivé';
                status.style.color = '#94a3b8';
            }
        }
    });
    
    if (delaySelect) {
        delaySelect.addEventListener('change', function() {
            notifDelay = parseInt(this.value);
            localStorage.setItem('notifDelay', notifDelay);
        });
    }
}

// ADHAN
function initAdhan() {
    const toggle = document.getElementById('adhan-toggle');
    const select = document.getElementById('adhan-select');
    const volumeSlider = document.getElementById('adhan-volume');
    const volumeValue = document.getElementById('volume-value');
    const testBtn = document.getElementById('test-adhan-btn');
    
    if (!toggle || !select || !volumeSlider || !testBtn) return;
    
    toggle.checked = adhanEnabled;
    select.value = selectedAdhan;
    volumeSlider.value = adhanVolume;
    if (volumeValue) volumeValue.textContent = adhanVolume + '%';
    
    toggle.addEventListener('change', function() {
        adhanEnabled = this.checked;
        localStorage.setItem('adhan', adhanEnabled);
    });
    
    select.addEventListener('change', function() {
        selectedAdhan = this.value;
        localStorage.setItem('selectedAdhan', selectedAdhan);
    });
    
    volumeSlider.addEventListener('input', function() {
        adhanVolume = parseInt(this.value);
        if (volumeValue) volumeValue.textContent = adhanVolume + '%';
        localStorage.setItem('volume', adhanVolume);
        if (adhanAudio) adhanAudio.volume = adhanVolume / 100;
    });
    
    testBtn.addEventListener('click', function() {
        playAdhan(true);
    });
}

function playAdhan(isTest = false) {
    if (adhanAudio) {
        adhanAudio.pause();
        adhanAudio.currentTime = 0;
    }
    
    adhanAudio = new Audio(selectedAdhan);
    adhanAudio.volume = adhanVolume / 100;
    
    adhanAudio.play()
        .then(() => {
            console.log('✅ Adhan joue');
            if (isTest && 'Notification' in window && Notification.permission === 'granted') {
                new Notification('🎵 Test de l\'adhan', {
                    body: 'L\'adhan est en cours de lecture...',
                    icon: 'icon-192.png'
                });
            }
        })
        .catch(err => {
            console.error('❌ Erreur:', err);
            alert('❌ Impossible de lire l\'adhan.');
        });
}

// RECHERCHE HADITHS
function initHadithSearch() {
    const searchInput = document.getElementById('hadith-search');
    if (!searchInput) return;
    
    searchInput.addEventListener('input', function() {
        if (typeof loadHadiths === 'function' && typeof displayHadiths === 'function') {
            const activeFilter = document.querySelector('.filter-btn.active');
            const filter = activeFilter ? activeFilter.dataset.filter : 'all';
            const hadiths = loadHadiths(filter, this.value);
            displayHadiths(hadiths);
        }
    });
    
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            if (typeof loadHadiths === 'function' && typeof displayHadiths === 'function') {
                const hadiths = loadHadiths(this.dataset.filter, searchInput.value);
                displayHadiths(hadiths);
            }
        });
    });
}

// NOTIFICATIONS AUTOMATIQUES
function checkPrayerNotifications() {
    if (!notificationsEnabled) return;
    
    const city1Times = localStorage.getItem('city1-times');
    if (!city1Times) return;
    
    const timings = JSON.parse(city1Times);
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    
    const prayers = [
        { name: 'Fajr', emoji: '🌅' },
        { name: 'Dhuhr', emoji: '☀️' },
        { name: 'Asr', emoji: '🌤️' },
        { name: 'Maghrib', emoji: '🌆' },
        { name: 'Isha', emoji: '🌙' }
    ];
    
    prayers.forEach(prayer => {
        const prayerTime = timings[prayer.name];
        if (!prayerTime) return;
        
        const [hours, minutes] = prayerTime.split(':').map(Number);
        const prayerMinutes = hours * 60 + minutes;
        const targetMinutes = prayerMinutes - notifDelay;
        
        if (currentMinutes === targetMinutes) {
            const notifKey = `notif-${prayer.name}-${notifDelay}-${now.toDateString()}`;
            if (localStorage.getItem(notifKey)) return;
            
            const body = notifDelay === 0
                ? `Il est temps de prier! (${prayerTime})`
                : `Prière dans ${notifDelay} minutes (${prayerTime})`;
            
            if ('Notification' in window && Notification.permission === 'granted') {
                new Notification(prayer.emoji + ' ' + prayer.name, {
                    body: body,
                    icon: 'icon-192.png'
                });
            }
            
            if (notifDelay === 0 && adhanEnabled) {
                setTimeout(() => playAdhan(false), 1000);
            }
            
            localStorage.setItem(notifKey, 'true');
        }
    });
}

// PWA
function initPWA() {
    const installBtn = document.getElementById('install-pwa-btn');
    if (!installBtn) return;
    
    installBtn.style.display = 'none';
    
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        installBtn.style.display = 'block';
    });
    
    installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) {
            alert('L\'application est déjà installée!');
            return;
        }
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        deferredPrompt = null;
        installBtn.style.display = 'none';
    });
}

window.playAdhan = playAdhan;
console.log('✅ settings.js chargé complètement!');
