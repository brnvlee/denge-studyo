# Denge Stüdyo

Telefon ve bilgisayar için bağımsız kasa ve üyelik uygulaması. Kaynak kodda müşteri verisi veya sunucu anahtarı yoktur. Örnek veriler geçicidir. Bu yazılım mali belge üretmez.

## GitHub Pages

1. Yeni bir GitHub deposu oluşturun. Eski uygulamanın deposunu kullanmayın. GitHub Pages için kod herkese açık olabilir. Kişisel verileri, raporları ve yedekleri asla depoya koymayın.
2. ZIP içeriğini çıkarın. index.html, style.css, app.js, sw.js, manifest.webmanifest ve üç PNG dosyasını main dalının köküne yükleyin. Derleme gerekmez.
3. Settings → Pages → Deploy from a branch → main → / (root) → Save. Yayın tamamlanınca Visit site ile HTTPS adresini açın.
4. iPhone için Safari → Paylaş → Ana Ekrana Ekle. Android için Chrome → ⋮ → Ana ekrana ekle → Yükle. İlk gerçek kaydı eklemeden önce simgeden açın. Ana ekran uygulaması ayrı bir depolama alanı kullanabilir.
5. Sürüm değiştirirken sw.js dosyasındaki cache adına yeni sürüm numarası verin. Önce şifreli bir yedek indirin. Eski sekmeleri kapatıp yeniden açın.

## İlk kullanım

- Örnek verilerle keşfet seçeneğini kullanın. Çıkışta deneme verileri silinir. Gerçek kasaya geçerken uzun, benzersiz bir parola oluşturun. Parolayı kaybederseniz kayıtlar kurtarılamaz.
- Cihaz kasası internetsiz çalışır. IndexedDB içindeki kayıt ve günlük kopyalar AES-GCM ile şifrelenir. Parola türetme için PBKDF2-SHA256 kullanılır. Aynı tarayıcı profiline ve site kökenine bağlıdır. Tarayıcı verilerini silmek kopyaları da siler. Ayarlar → Şifreli indir ile düzenli olarak farklı bir konuma kopyalayın. Geri yükle işlemi mevcut kasanın yerini alır. Eski parolayı girin, kayıt sayılarını kontrol edin ve onaylayın.
- Bulut kasası ayrı çalışır. İlk bağlantı cihaz kayıtlarını göndermez. Verileri taşımak isterseniz boş bulut kasasına şifreli yedeğinizi geri yükleyin. Bulutta internet gerekir.
- Girişte **Ödeme Takip yedeğini dene** ile eski uygulamanın JSON dosyasını seçin. İncele → Geçici kasada dene ile dosya bellekte açılır. Çıkış veya sayfa yenileme denemeyi sonlandırır. **Orijinali kasaya kaydet** yalnızca ilk yüklediğiniz verileri yeni veya boş cihaz kasasına şifreli kaydeder. Denemede eklediğiniz hareketler dışarıda kalır. Arşiv isimleri eski ödeme kayıtlarından gelir. Güncel aylık ücret karşılaştırması otomatik borç oluşturmaz.
- Eski uygulamadan aktar seçeneği boş kasada Ödeme Takip JSON yedeğini okur. Geçmiş gelir ve giderler ile kalan dersler, açık borç ve ödenmemiş taksitler taşınır. Geçmişin ödeme yöntemleri bilinmiyor olarak işaretlenir. Aynı borç iki yerde tanımlandıysa mükerrer olabilir. Eski taksitlerin ödeme durumunu, başlangıç tarihlerini ve toplamları elle doğrulayın. Kaynak uygulamaya hiçbir işlem gönderilmez.
- Öğrenci eklerken net paket ücreti, indirim, ders sayısı ve vade planını girin. Taksit planı ilk vadeden başlayarak aylık oluşur. Paketler otomatik yenilenmez. Dondurma, arşivleme, pasif yapma ve tarih değişikliği önceki borçları değiştirmez. Gerekirse Vade düzenle ile düzeltin.
- Otomatik tahsilat en eski borca dağılır. Belirli bir taksiti seçerek öncelik verebilirsiniz. Fazla ödeme alacak olur. İade önce alacağı düşürür, sonra son vadelerden başlayarak borcu açar. Paket ücreti de iptal edilecekse ayrıca ilgili vadeyi düzeltin.
- Ders kullanımı ve ek dersler işlem geçmişindedir. Tahsilat iptali bağlı ek dersleri de geri alır. Kullanılmış haklar eksiye düşecekse önce ders kaydı düzeltilmelidir. Düzeltilen fiş iptal edilip yeni numarayla kaydedilir.
- Gün sonu seçili tarihin kasa hareketlerini kilitler. Günün yeniden açılması gerekçeyle kaydedilir. Makbuzlar, ekstreler ve aylık raporlar tarayıcıdan yazdırılabilir. Excel dışa aktarımı SpreadsheetML XML biçimindedir. PDF ve Excel dosyaları şifresizdir.
- WhatsApp yalnızca elle onaylanan bir taslak açar. Göndermeden önce alıcıyı ve içeriği doğrulayın. Uygulama kendiliğinden bildirim veya mesaj göndermez.
- Cihaz kasasında tek yönetici vardır. Otomatik kilit 10 dakika hareketsizlikten sonra devreye girer.

## İsteğe bağlı Supabase bağlantısı

Yeni bir stüdyoya ayrılmış boş proje kullanın. Veri konumu, kullanıcı izinleri ve kişisel verilerin işlenme koşullarını gerçek kayıtlar öncesinde inceleyin.

1. Supabase SQL Editor içinde supabase.sql dosyasını bir kez çalıştırın. Auth panelinde herkese açık kaydı kapatın. Yönetici ve personeli davet edin.
2. Dosyanın sonundaki üyelik sorgusunu doğru e-posta ile ayrıca çalıştırın. admin yazabilir, viewer tüm kayıtları okuyabilir ama değiştiremez. Yalnızca tüm kayıtları görmesine izin verilen kişilere erişim verin. Üyeliği kaldırmak önceden indirilmiş kopyaları silmez.
3. Bulut hesabı formuna proje URL'si, yayımlanabilir anahtar, e-posta ve hesap parolasını yazın. Gizli sunucu anahtarı kullanmayın. Yönetici ilk girişte güçlü bir ortak kasa parolası belirler. Diğer yetkili hesaplar kendi e-posta ve parolalarıyla birlikte aynı kasa parolasını kullanır. Oturum süresi biterse yeniden giriş yapın.
4. Kayıt tek bir şifreli kasa olarak iletilir. Sunucu üst sınırı 15 MB, hizmet limitleri daha düşük olabilir. Büyük veri kümeleri için uygunluğu ayrıca test edin. Çakışan kayıtlar reddedilir. Ayarlar → Eşitle ile yenileyip girilen değişikliği tekrarlayın. Uygulama açıkken, form dışında yaklaşık 45 saniyede bir sürüm kontrolü yapılır.
5. İşlem yapılan günlerin son sürümü 30 günlük aralıkta tutulur. Temizlik bir sonraki kayıtta yapılır. Aynı gün eski sürümün üstüne yazılır. Büyük işlemlerden önce ayrıca şifreli dosya indirin. Sunucu olay kaydı özel şemadaki events tablosundadır. Aynı projedeki günlük kopyalar bağımsız felaket yedeği yerine geçmez.

## Doğrulama

Arayüz testleri yapay verilerle Chromium'da, SQL testleri PGlite üzerinde taklit Auth kullanıcılarıyla yapılmıştır. Gerçek Supabase projesi, yayımlanmış Pages adresi, iPhone ve Android'de kurulum ayrıca doğrulanmalıdır. tests klasörü isteğe bağlıdır. UI testi yalnızca boş bir yerel sunucuya bağlanır. Python Playwright ile Chromium gerekir. SQL testi Node ve @electric-sql/pglite gerektirir.
