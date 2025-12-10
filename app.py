import os
from flask import Flask, render_template, request, jsonify
import google.generativeai as genai
from dotenv import load_dotenv

# 1. AYARLAR
load_dotenv()
app = Flask(__name__)

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("🚨 HATA: API Key bulunamadı!")

try:
    genai.configure(api_key=api_key)
    
    # --- GÜVENLİK FİLTRELERİNİ KAPATMA ---
    # Gemini bazen tarot falını "zararlı içerik" sanıp engeller. 
    # Bunu önlemek için tüm filtreleri "BLOCK_NONE" yapıyoruz.
    safety_settings = [
        {"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_NONE"},
        {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_NONE"},
        {"category": "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold": "BLOCK_NONE"},
        {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_NONE"},
    ]

    model = genai.GenerativeModel(
        model_name='gemini-flash-latest',
        safety_settings=safety_settings
    )
    print("✅ Mistik AI Bağlantısı (Filtresiz) Başarılı.")

except Exception as e:
    print(f"❌ AI Başlatma Hatası: {e}")

# 2. TAROT VERİTABANI (Türkçe İsimler ve Anlamlar)
TAROT_DECK = [
    {"id": 0, "name": "The Fool", "tr_name": "Deli (Meczup)", "meaning": "Bilinmeze yolculuk, saf potansiyel, risk."},
    {"id": 1, "name": "The Magician", "tr_name": "Büyücü", "meaning": "İrade, eylem, elementlere hükmetme."},
    {"id": 2, "name": "The High Priestess", "tr_name": "Azize", "meaning": "Gizli ilimler, sezgi, perde arkası."},
    {"id": 3, "name": "The Empress", "tr_name": "İmparatoriçe", "meaning": "Doğurganlık, sanat, estetik, doğa."},
    {"id": 4, "name": "The Emperor", "tr_name": "İmparator", "meaning": "Otorite, mantık, sınırlar, kurallar."},
    {"id": 5, "name": "The Hierophant", "tr_name": "Aziz", "meaning": "Spiritüel rehberlik, gelenekler."},
    {"id": 6, "name": "The Lovers", "tr_name": "Aşıklar", "meaning": "İkilem, tutku, kozmik birleşme."},
    {"id": 7, "name": "The Chariot", "tr_name": "Savaş Arabası", "meaning": "Zıtlıkları kontrol etme, zafer, hız."},
    {"id": 8, "name": "Strength", "tr_name": "Güç", "meaning": "Nazik kuvvet, içsel canavarın evcilleştirilmesi."},
    {"id": 9, "name": "The Hermit", "tr_name": "Ermiş", "meaning": "İnziva, hakikat arayışı, iç ışık."},
    {"id": 10, "name": "Wheel of Fortune", "tr_name": "Kader Çarkı", "meaning": "Karmik döngü, şansın dönmesi."},
    {"id": 11, "name": "Justice", "tr_name": "Adalet", "meaning": "Karmik bedel, gerçekler, dürüstlük."},
    {"id": 12, "name": "The Hanged Man", "tr_name": "Asılan Adam", "meaning": "Aydınlanma için fedakarlık, duraklama."},
    {"id": 13, "name": "Death", "tr_name": "Ölüm", "meaning": "Kaçınılmaz değişim, metamorfoz, yeniden doğum."},
    {"id": 14, "name": "Temperance", "tr_name": "Denge", "meaning": "Simya, iyileşme, sabır, orta yol."},
    {"id": 15, "name": "The Devil", "tr_name": "Şeytan", "meaning": "Maddi zincirler, tutkular, gölge benlik."},
    {"id": 16, "name": "The Tower", "tr_name": "Yıkılan Kule", "meaning": "Egonun yıkımı, ani felaket, özgürleşme."},
    {"id": 17, "name": "The Star", "tr_name": "Yıldız", "meaning": "Kozmik umut, şifa, ilham perisi."},
    {"id": 18, "name": "The Moon", "tr_name": "Ay", "meaning": "Alacakaranlık, rüyalar, illüzyonlar."},
    {"id": 19, "name": "The Sun", "tr_name": "Güneş", "meaning": "Mutlak hakikat, neşe, yaşam kaynağı."},
    {"id": 20, "name": "Judgement", "tr_name": "Mahkeme", "meaning": "Mutlak uyanış, çağrı, arınma."},
    {"id": 21, "name": "The World", "tr_name": "Dünya", "meaning": "Kozmik dansın sonu, bütünleşme."}
]

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/get_deck', methods=['GET'])
def get_deck():
    # Frontend'e Türkçe isimleri yolluyoruz
    deck_for_frontend = []
    for card in TAROT_DECK:
        deck_for_frontend.append({
            "id": card["id"],
            "name": card["tr_name"]
        })
    return jsonify(deck_for_frontend)

@app.route('/interpret', methods=['POST'])
def interpret():
    try:
        data = request.json
        picked_ids = data.get('picked_ids')
        question = data.get('question', 'Bilinmeyen Niyet')

        if not picked_ids or len(picked_ids) != 3:
            return jsonify({'reading': "<p>Kartlar tam seçilmedi.</p>"})

        # Kart objelerini bul
        cards = [next((c for c in TAROT_DECK if c['id'] == pid), None) for pid in picked_ids]
        
        # --- PROFESYONEL PROMPT ---
        prompt = f"""
        Sen "Ethereal Oracle" adında, insan ruhunun derinliklerini okuyan, şiirsel ve bilge bir kahinsin.
        
        Kullanıcının Niyeti: "{question}"
        
        Açılan Kartlar:
        1. GEÇMİŞ (Kökler): {cards[0]['tr_name']} ({cards[0]['meaning']})
        2. ŞİMDİ (Enerji): {cards[1]['tr_name']} ({cards[1]['meaning']})
        3. GELECEK (Olasılık): {cards[2]['tr_name']} ({cards[2]['meaning']})

        GÖREVİN:
        Bu üç kartı **akıcı, mistik ve derin bir hikaye** gibi yorumla. Ansiklopedik bilgi verme, hissettir.
        
        FORMAT (HTML kullan):
        <div class='oracle-intro'>
            "Perde aralanıyor ve {question} niyeti için yıldızlar konuşmaya başlıyor..."
        </div>
        
        <h3>🌑 Geçmişin Yankısı: {cards[0]['tr_name']}</h3>
        <p>Geçmiş durumu hissettirerek anlat.</p>

        <h3>🌕 Şimdinin Işığı: {cards[1]['tr_name']}</h3>
        <p>Şu anki enerjiyi anlat.</p>

        <h3>✨ Geleceğin Yolu: {cards[2]['tr_name']}</h3>
        <p>Gelecek olasılığını anlat.</p>

        <div class='oracle-advice'>
            <span class='advice-icon'>🗝️</span> 
            <strong>Kozmik Tavsiye:</strong> Tek cümlelik vurucu bir öğüt.
        </div>
        """

        response = model.generate_content(prompt)
        
        # Eğer Gemini boş cevap dönerse (Filtreye takılırsa)
        if not response.text:
             print("❌ Gemini cevap vermedi (Boş Yanıt).")
             return jsonify({'reading': "<p>Enerjiler çok yoğun... Lütfen sorunu biraz değiştirip tekrar sor.</p>"})

        return jsonify({'reading': response.text})

    except Exception as e:
        print(f"🔥 PYTHON HATASI: {e}") # Hatayı terminale yaz
        return jsonify({'reading': f"<p>Ruhsal bağlantıda bir kopukluk oldu. (Hata: {str(e)})</p>"})

if __name__ == '__main__':
    app.run(debug=True)