# Tahta

**Türk öğretmenler için el çizimi tarzı işbirlikçi beyaz tahta uygulaması.**

> Ibrahim Bilgin — [Hovnect](https://hovnect.com) altyapısı ile geliştirilmiştir.

---

## Özellikler

- El çizimi stili şekiller (rough.js ile)
- Dikdörtgen, elips, elmas, ok, çizgi, kalem, metin araçları
- Dolgu stili: boş, tarama, çapraz, düz
- Kontur ve dolgu rengi seçimi
- Katman yönetimi (öne/arkaya taşı)
- Geri al / Yeniden yap
- Seçimi PNG olarak dışa aktar
- Yakınlaştır / Uzaklaştır (Ctrl+Tekerlek veya dokunmatik)
- Tam Türkçe arayüz
- Koyu / Açık tema
- LocalStorage ile otomatik kayıt

## Kullanılan Teknolojiler

| Teknoloji | Amaç |
|-----------|------|
| React + Vite | Arayüz |
| TypeScript | Tip güvenliği |
| Tailwind CSS + shadcn/ui | Bileşenler |
| rough.js | El çizimi renderlama |
| perfect-freehand | Kalem çizgisi |
| Zustand | Durum yönetimi |
| HTML5 Canvas | Çizim yüzeyi |

## Klavye Kısayolları

| Kısayol | Araç |
|---------|------|
| V | Seçim |
| R | Dikdörtgen |
| O | Daire |
| D | Elmas |
| A | Ok |
| L | Çizgi |
| P | Kalem |
| T | Metin |
| E | Silgi |
| H | El (kaydır) |
| Ctrl+Z | Geri Al |
| Ctrl+D | Çoğalt |
| Ctrl+A | Tümünü Seç |
| Delete | Sil |

## Geliştirme

```bash
pnpm install
pnpm --filter @workspace/tahta run dev
```

---

*Hovnect altyapısı üzerinde Ibrahim Bilgin tarafından geliştirilmiştir.*
