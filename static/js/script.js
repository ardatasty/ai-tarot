/**
 * ETHEREAL ORACLE - JAVASCRIPT MOTORU
 * Bu dosya tüm animasyonları, sesleri ve AI iletişimini yönetir.
 */

// --- GLOBAL DEĞİŞKENLER ---
let fullDeck = [];       // Backend'den gelen tüm kart bilgileri
let pickedCards = [];    // Kullanıcının seçtiği kart ID'leri
const MAX_PICK = 3;      // Seçilecek kart sayısı
let isMusicPlaying = false;

// Ses Elementleri
const bgMusic    = document.getElementById('bgMusic');
const sfxShuffle = document.getElementById('sfxShuffle');
const sfxPick    = document.getElementById('sfxPick');
const sfxReveal  = document.getElementById('sfxReveal');

// Ses Ayarları (elemana ulaşılamazsa hata vermesin diye kontrol)
if (bgMusic)    bgMusic.volume    = 0.3; // Müzik sesi %30
if (sfxShuffle) sfxShuffle.volume = 0.6;
if (sfxPick)    sfxPick.volume    = 0.5;

// --- 1. SİTE YÜKLENDİĞİNDE (PRELOADER) ---
window.onload = function () {
    // 2.5 saniye sonra yükleme ekranını kaldır
    setTimeout(() => {
        const preloader = document.getElementById('preloader');
        if (!preloader) return;

        preloader.style.opacity = '0';
        setTimeout(() => {
            preloader.style.display = 'none';
        }, 1000);
    }, 2500);

    // Giriş kutusuna odaklan
    const input = document.getElementById('userQuestion');
    if (input) {
        input.focus();

        // Enter tuşu ile ritüeli başlat
        input.addEventListener('keypress', function (event) {
            if (event.key === 'Enter') startRitual();
        });
    }
};

// --- 2. MÜZİK KONTROLÜ ---
function toggleMusic() {
    if (!bgMusic) return;

    const btn = document.getElementById('musicToggle');
    if (isMusicPlaying) {
        bgMusic.pause();
        if (btn) btn.innerHTML = '<i class="fas fa-volume-mute"></i>';
        isMusicPlaying = false;
    } else {
        bgMusic.play().catch(e => console.log('Oynatma hatası:', e));
        if (btn) btn.innerHTML = '<i class="fas fa-music"></i>';
        isMusicPlaying = true;
    }
}

// --- 3. RİTÜELİ BAŞLAT (Sahne 1 -> Sahne 2) ---
async function startRitual() {
    const inputEl = document.getElementById('userQuestion');
    if (!inputEl) return;

    const question = inputEl.value.trim();

    // Validasyon
    if (question.length < 3) {
        inputEl.style.borderBottom = '2px solid red';
        inputEl.placeholder = 'LÜTFEN BİR NİYET BELİRLE...';
        setTimeout(() => (inputEl.style.borderBottom = '2px solid #ffd700'), 1500);
        return;
    }

    // Müziği başlat (Eğer kullanıcı kapatmadıysa)
    if (!isMusicPlaying) toggleMusic();

    // Sahne Geçişi Animasyonu
    const intro = document.getElementById('introSection');
    const table = document.getElementById('tableSection');
    if (intro && table) {
        intro.style.opacity = '0';
        setTimeout(() => {
            intro.classList.add('hidden');
            table.classList.remove('hidden');
        }, 1000);
    }

    // Backend'den Desteyi Çek
    try {
        const response = await fetch('/get_deck');
        fullDeck = await response.json();
        renderTable(fullDeck);
    } catch (error) {
        alert('Ruhlarla bağlantı koptu (API Hatası). Sayfayı yenile.');
    }
}

// --- 4. KARTLARI MASAYA DİZME ---
function renderTable(deck) {
    const grid = document.getElementById('tarotGrid');
    if (!grid) return;

    grid.innerHTML = '';

    // Kartları oluştur
    deck.forEach(card => {
        const cardHTML = `
            <div class="card-container shuffling" id="card-${card.id}" onclick="pickCard(${card.id})">
                <div class="card-inner">
                    <div class="card-back">✦</div>
                    <div class="card-front">
                        <img src="/static/images/cards/${card.id}.jpg"
                             style="width:100%; height:100%; object-fit:cover;"
                             onerror="this.style.display='none'">
                        <div class="card-label">${card.name}</div>
                    </div>
                </div>
            </div>
        `;
        grid.innerHTML += cardHTML;
    });

    // Karıştırma Sesi
    if (sfxShuffle) {
        sfxShuffle.currentTime = 0;
        sfxShuffle.play();
    }

    // 2.5 saniye sonra karıştırmayı durdur ve seçimi aç
    setTimeout(() => {
        document
            .querySelectorAll('.card-container')
            .forEach(el => el.classList.remove('shuffling'));

        const instr = document.getElementById('instructionText');
        if (instr) instr.innerText = 'Enerjini hisset ve 3 kart seç...';

        // İlk noktayı yak
        const dot1 = document.getElementById('dot1');
        if (dot1) {
            dot1.style.opacity = '1';
            dot1.style.boxShadow = '0 0 10px #fff';
        }
    }, 2500);
}

// --- 5. KART SEÇME ---
function pickCard(id) {
    // Limit kontrolü ve mükerrer seçim engelleme
    if (pickedCards.length >= MAX_PICK || pickedCards.includes(id)) return;

    const cardEl = document.getElementById(`card-${id}`);
    if (!cardEl) return;

    // Efektler
    if (sfxPick) {
        sfxPick.currentTime = 0;
        sfxPick.play();
    }

    cardEl.classList.add('selected'); // Havalanır ve parlar
    cardEl.classList.add('flipped');  // Döner

    // Listeye ekle
    pickedCards.push(id);

    // İlerleme çubuğunu güncelle
    const dot2 = document.getElementById('dot2');
    const dot3 = document.getElementById('dot3');
    if (pickedCards.length === 1 && dot2) {
        dot2.style.opacity = '1';
        dot2.style.boxShadow = '0 0 10px #fff';
    } else if (pickedCards.length === 2 && dot3) {
        dot3.style.opacity = '1';
        dot3.style.boxShadow = '0 0 10px #fff';
    }

    // 3 Kart seçildi mi?
    if (pickedCards.length === MAX_PICK) {
        const instr = document.getElementById('instructionText');
        if (instr) instr.innerText = 'Kaderin mühürlendi...';
        setTimeout(revealProphecy, 1500); // 1.5 saniye bekle ve sonucu göster
    }
}

// --- 6. SONUÇ EKRANI (KEHANET) ---
async function revealProphecy() {
    // Sahne Geçişi (Masa -> Sonuç)
    const tableSec = document.getElementById('tableSection');
    const resultSec = document.getElementById('resultSection');
    if (tableSec && resultSec) {
        tableSec.classList.add('hidden');
        resultSec.classList.remove('hidden');
    }

    // Açılma sesi
    if (sfxReveal) {
        sfxReveal.currentTime = 0;
        sfxReveal.play();
    }

    // Seçilen Kartların Minyatürlerini Göster
    const miniDisplay = document.getElementById('revealedCardsContainer');
    if (miniDisplay) {
        miniDisplay.innerHTML = '';

        pickedCards.forEach(id => {
            const cardInfo = fullDeck.find(c => c.id === id);
            if (cardInfo) {
                miniDisplay.innerHTML += `
                    <div class="mini-card" style="
                        background-image: url('/static/images/cards/${id}.jpg');
                        background-size: cover;
                        border: 1px solid #ffd700;">
                    </div>
                `;
            }
        });
    }

    // API'ye Sor
    const question = document.getElementById('userQuestion')
        ? document.getElementById('userQuestion').value
        : '';
    const aiBox = document.getElementById('aiResponse');

    if (aiBox) {
        aiBox.innerHTML =
            "<p style='text-align:center; color:#888;'><i>Yıldızların dizilimi okunuyor...</i></p>";
    }

    try {
        const response = await fetch('/interpret', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ picked_ids: pickedCards, question: question })
        });

        // 🔧 BURASI ARTIK DOĞRU
        const data = await response.json();

        if (aiBox) {
            // Daktilo Efektini Başlat
            typeWriter(data.reading || '', aiBox);
        }
    } catch (err) {
        if (aiBox) {
            aiBox.innerHTML =
                "<p style='color:red'>Enerji akışında hata. Lütfen tekrar dene.</p>";
        }
        console.error(err);
    }
}

// --- 7. AKILLI DAKTİLO FONKSİYONU + TAG FİLTRESİ ---
function typeWriter(htmlText, element) {
    element.innerHTML = '';

    // İmleç
    const cursor = document.createElement('span');
    cursor.className = 'cursor-blink';
    element.appendChild(cursor);

    let i = 0;

    function type() {
        if (i < htmlText.length) {
            if (htmlText.charAt(i) === '<') {
                let tag = '';

                // Tamamlanana kadar (>) oku
                while (i < htmlText.length && htmlText.charAt(i) !== '>') {
                    tag += htmlText.charAt(i);
                    i++;
                }
                tag += '>';
                i++;

                const safeTag = sanitizeTag(tag);
                if (safeTag) {
                    cursor.insertAdjacentHTML('beforebegin', safeTag);
                }
            } else {
                cursor.insertAdjacentText('beforebegin', htmlText.charAt(i));
                i++;
            }

            // Hız ayarı (15ms)
            setTimeout(type, 15);
        } else {
            // Yazma bitti
            cursor.style.display = 'none';
            const actions = document.querySelector('.actions');
            if (actions) actions.classList.add('visible');
        }
    }

    type();
}

// Sadece belli tag'lere izin veriyoruz.
function sanitizeTag(tag) {
    const allowedTags = ['p', 'b', 'i', 'u', 'br', 'strong', 'em', 'span'];

    const tagNameMatch = tag.match(/^<\/?([a-zA-Z0-9]+)(\\s[^>]*)?>$/);
    if (!tagNameMatch) return '';

    const tagName = tagNameMatch[1].toLowerCase();
    if (!allowedTags.includes(tagName)) return '';

    if (tag.startsWith('</')) {
        return `</${tagName}>`;
    } else {
        return `<${tagName}>`;
    }
}

// --- 8. WHATSAPP PAYLAŞMA ---
function shareWhatsapp() {
    const ai = document.getElementById('aiResponse');
    if (!ai) return;

    const text = ai.innerText || '';
    const cleanText =
        text.length > 500 ? text.slice(0, 500) + '... (devamı uygulamada)' : text;

    const url =
        'https://wa.me/?text=' +
        encodeURIComponent('🔮 *Ethereal Oracle Tarot Falım:*\n\n' + cleanText);
    window.open(url, '_blank');
}
