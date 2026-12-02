import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import mammoth from 'mammoth';
import { GEMINI_MODEL, SISTEM_TALIMATI } from '@/lib/talimat';
import type { HamSoru, ZorlukSeviyesi } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_EXTRACTED_CHARS = 350_000;

function hataKotaMi(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; code?: number; message?: string };
  if (e.status === 429 || e.code === 429) return true;
  const msg = (e.message ?? '').toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit')
  );
}

function hataMesajiOzetle(err: unknown): { status: number; mesaj: string } {
  if (!err) {
    return { status: 500, mesaj: 'Bilinmeyen bir hata oluştu.' };
  }
  const e = err as { status?: number; code?: number; message?: string };
  const raw = err instanceof Error ? err.message.trim() : String(err);
  const lower = raw.toLowerCase();

  if (
    e.status === 503 ||
    e.code === 503 ||
    lower.includes('"code":503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand')
  ) {
    return {
      status: 503,
      mesaj:
        'Yapay zeka servisi şu anda yoğun (503). Lütfen biraz bekleyip tekrar deneyin.',
    };
  }

  if (
    e.status === 403 ||
    e.code === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key')
  ) {
    return {
      status: 403,
      mesaj:
        'Sunucudaki GEMINI_API_KEY geçersiz veya yetkisiz görünüyor. API anahtarını kontrol edin.',
    };
  }

  if (e.status === 404 || e.code === 404 || lower.includes('not_found')) {
    return {
      status: 404,
      mesaj: `Seçili model (${GEMINI_MODEL}) bulunamadı veya şu an erişilemiyor.`,
    };
  }

  if (!raw) {
    return { status: 500, mesaj: 'Sunucu tarafında beklenmeyen bir hata oluştu.' };
  }

  return {
    status: 500,
    mesaj: `Sorular çıkarılırken bir hata oluştu: ${
      raw.length > 240 ? `${raw.slice(0, 240)}...` : raw
    }`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY ortam değişkeni sunucuda tanımlı değil.' },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const dosya = formData.get('dosya');
    const konuEtiketi = String(formData.get('konuEtiketi') ?? '').trim();
    const sinifSeviyesi = String(formData.get('sinifSeviyesi') ?? '').trim();
    const soruSayisi = Number(formData.get('soruSayisi') ?? 10);
    const kolaySayisi = Number(formData.get('kolaySayisi') ?? 0);
    const ortaSayisi = Number(formData.get('ortaSayisi') ?? 0);
    const zorSayisi = Number(formData.get('zorSayisi') ?? 0);

    if (!(dosya instanceof File)) {
      return NextResponse.json(
        { error: 'Lütfen PDF, DOCX veya TXT formatında bir belge yükleyin.' },
        { status: 400 }
      );
    }

    if (dosya.size === 0) {
      return NextResponse.json(
        { error: 'Yüklenen dosya boş görünüyor.' },
        { status: 400 }
      );
    }

    if (dosya.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Dosya çok büyük. Belgeyi bölün ya da metnini TXT olarak kaydedin.' },
        { status: 400 }
      );
    }

    if (!konuEtiketi) {
      return NextResponse.json(
        { error: 'Konu etiketi boş bırakılamaz.' },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(soruSayisi) ||
      soruSayisi < 5 ||
      soruSayisi > 20 ||
      kolaySayisi < 0 ||
      ortaSayisi < 0 ||
      zorSayisi < 0 ||
      kolaySayisi + ortaSayisi + zorSayisi !== soruSayisi
    ) {
      return NextResponse.json(
        {
          error:
            'Soru sayısı 5 ile 20 arasında olmalı ve kolay, orta, zor sayılarının toplamı soru sayısına eşit olmalıdır.',
        },
        { status: 400 }
      );
    }

    const dosyaAdi = dosya.name.toLowerCase();
    const mimeType = (dosya.type || '').toLowerCase();
    const arrayBuffer = await dosya.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const isPdf = dosyaAdi.endsWith('.pdf') || mimeType === 'application/pdf';
    const isDocx =
      dosyaAdi.endsWith('.docx') ||
      mimeType ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const isTxt = dosyaAdi.endsWith('.txt') || mimeType.startsWith('text/plain');

    if (!isPdf && !isDocx && !isTxt) {
      return NextResponse.json(
        { error: 'Desteklenmeyen dosya türü. Yalnızca PDF, DOCX veya TXT yükleyebilirsiniz.' },
        { status: 400 }
      );
    }

    const kullaniciIstegiMetni = `Aşağıdaki ölçütlere göre yüklenen belgeden bilgi yarışması soruları hazırla:
- Konu etiketi: ${konuEtiketi}
- Sınıf seviyesi: ${sinifSeviyesi || 'Belirtilmedi'}
- Toplam soru sayısı: ${soruSayisi}
- Zorluk dağılımı: ${kolaySayisi} kolay, ${ortaSayisi} orta, ${zorSayisi} zor

Kurallar:
- Yalnızca belgedeki bilgileri kullan.
- Belge ders notuysa metindeki bilgilerden yeni sorular üret; belgede zaten sorular varsa yalnızca belgedeki bilgiye sadık kalarak bunları istenen 4 seçenekli yapıya dönüştür.
- Tam ${soruSayisi} adet soru üret.
- Her soruda tam 4 seçenek olsun; "hepsi" veya "hiçbiri" kullanma.
- dogruCevap alanı secenekler dizisindeki metinlerden biriyle harfi harfine aynı olsun.
- aciklama alanı tek bir cümle olsun.
- zorluk alanı yalnızca "kolay", "orta" veya "zor" değerini alsın.
- belgedekiYeri alanına sorunun dayandığı sayfa numarasını veya bölüm başlığını yaz.
- Kişi adı, öğrenci bilgisi gibi kişisel verileri kesinlikle sorulara dahil etme.`;

    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (isPdf) {
      parts.push({
        inlineData: {
          mimeType: 'application/pdf',
          data: buffer.toString('base64'),
        },
      });
      parts.push({ text: kullaniciIstegiMetni });
    } else if (isDocx) {
      const sonuc = await mammoth.extractRawText({ buffer });
      const cikarilanMetin = sonuc.value.trim();
      if (!cikarilanMetin) {
        return NextResponse.json(
          { error: 'DOCX belgesinden okunabilir metin çıkarılamadı.' },
          { status: 400 }
        );
      }
      const kirpilmisMetin =
        cikarilanMetin.length > MAX_EXTRACTED_CHARS
          ? cikarilanMetin.slice(0, MAX_EXTRACTED_CHARS)
          : cikarilanMetin;
      parts.push({
        text: `${kullaniciIstegiMetni}\n\n--- BELGE METNİ BAŞLANGICI ---\n${kirpilmisMetin}\n--- BELGE METNİ BİTİŞİ ---`,
      });
    } else {
      const duzMetin = buffer.toString('utf-8').trim();
      if (!duzMetin) {
        return NextResponse.json(
          { error: 'TXT dosyası okunabilir metin içermiyor.' },
          { status: 400 }
        );
      }
      const kirpilmisMetin =
        duzMetin.length > MAX_EXTRACTED_CHARS
          ? duzMetin.slice(0, MAX_EXTRACTED_CHARS)
          : duzMetin;
      parts.push({
        text: `${kullaniciIstegiMetni}\n\n--- BELGE METNİ BAŞLANGICI ---\n${kirpilmisMetin}\n--- BELGE METNİ BİTİŞİ ---`,
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const geminiIstegi = ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: { parts },
      config: {
        systemInstruction: SISTEM_TALIMATI,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sorular: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  soru: {
                    type: Type.STRING,
                    description: 'En fazla 25 kelimelik açık soru metni.',
                  },
                  secenekler: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Tam 4 adet seçenek metni; her biri en fazla 6 kelime.',
                  },
                  dogruCevap: {
                    type: Type.STRING,
                    description: 'secenekler listesindeki seçeneklerden biriyle birebir aynı doğru cevap.',
                  },
                  aciklama: {
                    type: Type.STRING,
                    description: 'Doğru cevabı belgeye dayanarak açıklayan tek cümle.',
                  },
                  zorluk: {
                    type: Type.STRING,
                    enum: ['kolay', 'orta', 'zor'],
                    description: 'Sorunun zorluğu: kolay, orta veya zor.',
                  },
                  belgedekiYeri: {
                    type: Type.STRING,
                    description: 'Sorunun dayandığı sayfa numarası veya bölüm başlığı.',
                  },
                },
                required: [
                  'soru',
                  'secenekler',
                  'dogruCevap',
                  'aciklama',
                  'zorluk',
                  'belgedekiYeri',
                ],
              },
            },
          },
          required: ['sorular'],
        },
      },
    });

    let zamanAsimiId: ReturnType<typeof setTimeout> | undefined;
    const zamanAsimi = new Promise<never>((_, reject) => {
      zamanAsimiId = setTimeout(() => {
        reject(new Error('TIMEOUT_45S'));
      }, 45_000);
    });

    let response;
    try {
      response = await Promise.race([geminiIstegi, zamanAsimi]);
    } finally {
      if (zamanAsimiId) clearTimeout(zamanAsimiId);
    }

    const hamMetin = (response.text ?? '').trim();
    if (!hamMetin) {
      return NextResponse.json(
        { error: 'Modelden boş yanıt alındı. Lütfen belge içeriğini kontrol edip tekrar deneyin.' },
        { status: 502 }
      );
    }

    const hamJson = hamMetin
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed: { sorular?: unknown[] };
    try {
      parsed = JSON.parse(hamJson);
    } catch {
      return NextResponse.json(
        { error: 'Model yanıtı geçerli JSON formatında çözümlenemedi.' },
        { status: 502 }
      );
    }

    const hamListe = Array.isArray(parsed.sorular) ? parsed.sorular : [];
    const sorular: HamSoru[] = [];

    for (const item of hamListe) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const soru = typeof obj.soru === 'string' ? obj.soru.trim() : '';
      const aciklama = typeof obj.aciklama === 'string' ? obj.aciklama.trim() : '';
      const belgedekiYeri =
        typeof obj.belgedekiYeri === 'string' && obj.belgedekiYeri.trim()
          ? obj.belgedekiYeri.trim()
          : 'Belirtilmedi';
      const seceneklerHam = Array.isArray(obj.secenekler)
        ? obj.secenekler
            .map((s) => (typeof s === 'string' ? s.trim() : ''))
            .filter(Boolean)
        : [];
      const zorlukHam =
        typeof obj.zorluk === 'string'
          ? obj.zorluk.trim().toLocaleLowerCase('tr-TR')
          : 'orta';
      const zorluk: ZorlukSeviyesi =
        zorlukHam === 'kolay' || zorlukHam === 'orta' || zorlukHam === 'zor'
          ? zorlukHam
          : 'orta';

      if (!soru || seceneklerHam.length !== 4) continue;

      const dogruHam =
        typeof obj.dogruCevap === 'string' ? obj.dogruCevap.trim() : '';
      const eslesen =
        seceneklerHam.find((s) => s === dogruHam) ??
        seceneklerHam.find(
          (s) => s.toLocaleLowerCase('tr-TR') === dogruHam.toLocaleLowerCase('tr-TR')
        ) ??
        seceneklerHam[0];

      sorular.push({
        soru,
        secenekler: [
          seceneklerHam[0],
          seceneklerHam[1],
          seceneklerHam[2],
          seceneklerHam[3],
        ],
        dogruCevap: eslesen,
        aciklama: aciklama || 'Belgedeki bilgiye dayanmaktadır.',
        zorluk,
        belgedekiYeri,
      });
    }

    if (sorular.length === 0) {
      return NextResponse.json(
        { error: 'Belgeden geçerli formatta soru üretilemedi. Belge metninin anlaşılır olduğundan emin olun.' },
        { status: 422 }
      );
    }

    return NextResponse.json({ sorular });
  } catch (err) {
    if (hataKotaMi(err)) {
      return NextResponse.json(
        {
          error:
            'Bugünkü ücretsiz kota dolmuş olabilir. Daha sonra tekrar deneyin, belgeyi bölün ya da soruları elle ekleyin.',
        },
        { status: 429 }
      );
    }

    if (err instanceof Error && err.message === 'TIMEOUT_45S') {
      return NextResponse.json(
        {
          error:
            'Yapay zeka yanıtı 45 saniye içinde gelmedi (zaman aşımı). Lütfen belgeyi bölerek veya biraz sonra tekrar deneyin.',
        },
        { status: 504 }
      );
    }

    const ozet = hataMesajiOzetle(err);
    return NextResponse.json({ error: ozet.mesaj }, { status: ozet.status });
  }
}
