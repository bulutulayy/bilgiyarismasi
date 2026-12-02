import type { BankaSorusu, HamSoru, IncelemeSorusu, ZorlukSeviyesi } from './types';

const STORAGE_KEY = 'bilgi_yarismasi_soru_bankasi_v1';

export function soruMetniNormalize(metin: string): string {
  return metin.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');
}

export function yeniSoruKimligiUret(mevcutIds: Set<string>): string {
  let deneme = 0;
  while (deneme < 50) {
    const rastgele =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().slice(0, 8).toUpperCase()
        : Math.random().toString(36).slice(2, 10).toUpperCase();
    const id = `SR-${rastgele}`;
    if (!mevcutIds.has(id)) {
      return id;
    }
    deneme += 1;
  }
  return `SR-${Date.now().toString(36).toUpperCase()}`;
}

const BOS_BANKA: BankaSorusu[] = [];
const BANKA_EVENT = 'soru-bankasi-degisti';
let sonHamVeri: string | null | undefined = undefined;
let sonParsedVeri: BankaSorusu[] = BOS_BANKA;

export function bankayiOku(): BankaSorusu[] {
  if (typeof window === 'undefined') return BOS_BANKA;
  try {
    const ham = window.localStorage.getItem(STORAGE_KEY);
    if (!ham) return BOS_BANKA;
    const parsed = JSON.parse(ham);
    if (!Array.isArray(parsed)) return BOS_BANKA;
    return parsed.filter(
      (item): item is BankaSorusu =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.soru === 'string' &&
        Array.isArray(item.secenekler) &&
        item.secenekler.length === 4 &&
        typeof item.dogruCevap === 'string' &&
        typeof item.aciklama === 'string' &&
        (item.zorluk === 'kolay' || item.zorluk === 'orta' || item.zorluk === 'zor') &&
        typeof item.belgedekiYeri === 'string'
    );
  } catch {
    return BOS_BANKA;
  }
}

export function bankaClientSnapshot(): BankaSorusu[] {
  if (typeof window === 'undefined') return BOS_BANKA;
  try {
    const ham = window.localStorage.getItem(STORAGE_KEY);
    if (ham === sonHamVeri) return sonParsedVeri;
    sonHamVeri = ham;
    sonParsedVeri = bankayiOku();
    return sonParsedVeri;
  } catch {
    return BOS_BANKA;
  }
}

export function bankaServerSnapshot(): BankaSorusu[] {
  return BOS_BANKA;
}

export function bankaAboneOl(dinleyici: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handle = () => dinleyici();
  window.addEventListener('storage', handle);
  window.addEventListener(BANKA_EVENT, handle);
  return () => {
    window.removeEventListener('storage', handle);
    window.removeEventListener(BANKA_EVENT, handle);
  };
}

export function bankayiKaydet(sorular: BankaSorusu[]): void {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(sorular);
  window.localStorage.setItem(STORAGE_KEY, serialized);
  sonHamVeri = serialized;
  sonParsedVeri = sorular;
  window.dispatchEvent(new Event(BANKA_EVENT));
}

export function ayniSoruVarMi(
  banka: BankaSorusu[],
  soruMetni: string,
  haricTutulanId?: string
): BankaSorusu | undefined {
  const hedef = soruMetniNormalize(soruMetni);
  if (!hedef) return undefined;
  return banka.find(
    (s) => s.id !== haricTutulanId && soruMetniNormalize(s.soru) === hedef
  );
}

export interface IceAktarmaHatasi {
  satir: number;
  sebep: string;
}

export interface IceAktarmaSonucu {
  gecerliler: IncelemeSorusu[];
  hatalar: IceAktarmaHatasi[];
  genelHata?: string;
}

export function jsonIceAktarVeDenetle(hamMetin: string): IceAktarmaSonucu {
  const temiz = hamMetin.trim();
  if (!temiz) {
    return {
      gecerliler: [],
      hatalar: [],
      genelHata: 'Lütfen bir JSON dosyası yükleyin veya JSON metnini yapıştırın.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(temiz);
  } catch (err) {
    const mesaj = err instanceof Error ? err.message : 'Geçersiz JSON sözdizimi.';
    return {
      gecerliler: [],
      hatalar: [],
      genelHata: `JSON ayrıştırılamadı: ${mesaj}`,
    };
  }

  let kayitlar: unknown[];
  if (Array.isArray(parsed)) {
    kayitlar = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    'sorular' in parsed &&
    Array.isArray((parsed as { sorular: unknown }).sorular)
  ) {
    kayitlar = (parsed as { sorular: unknown[] }).sorular;
  } else {
    return {
      gecerliler: [],
      hatalar: [],
      genelHata: 'JSON kökü bir soru dizisi ([...]) veya { "sorular": [...] } yapısında olmalıdır.',
    };
  }

  if (kayitlar.length === 0) {
    return {
      gecerliler: [],
      hatalar: [],
      genelHata: 'JSON içinde hiç soru kaydı bulunamadı.',
    };
  }

  const gecerliler: IncelemeSorusu[] = [];
  const hatalar: IceAktarmaHatasi[] = [];

  kayitlar.forEach((kayit, index) => {
    const satir = index + 1;
    if (!kayit || typeof kayit !== 'object' || Array.isArray(kayit)) {
      hatalar.push({ satir, sebep: 'Kayıt bir JSON nesnesi değil.' });
      return;
    }

    const obj = kayit as Record<string, unknown>;
    const eksikler: string[] = [];

    const soru = typeof obj.soru === 'string' ? obj.soru.trim() : '';
    if (!soru) eksikler.push('soru');

    const aciklama = typeof obj.aciklama === 'string' ? obj.aciklama.trim() : '';
    if (!aciklama) eksikler.push('aciklama');

    const belgedekiYeri =
      typeof obj.belgedekiYeri === 'string' ? obj.belgedekiYeri.trim() : '';
    if (!belgedekiYeri) eksikler.push('belgedekiYeri');

    const dogruCevapHam =
      typeof obj.dogruCevap === 'string' ? obj.dogruCevap.trim() : '';
    if (!dogruCevapHam) eksikler.push('dogruCevap');

    const zorlukHam =
      typeof obj.zorluk === 'string'
        ? obj.zorluk.trim().toLocaleLowerCase('tr-TR')
        : '';
    if (!zorlukHam) eksikler.push('zorluk');

    if (!Array.isArray(obj.secenekler)) {
      eksikler.push('secenekler');
    }

    if (eksikler.length > 0) {
      hatalar.push({
        satir,
        sebep: `Eksik veya boş alan(lar): ${eksikler.join(', ')}.`,
      });
      return;
    }

    const hamSecenekler = (obj.secenekler as unknown[]).map((s) =>
      typeof s === 'string' ? s.trim() : ''
    );
    if (hamSecenekler.length !== 4 || hamSecenekler.some((s) => !s)) {
      hatalar.push({
        satir,
        sebep: `secenekler tam 4 adet dolu metin içermelidir (bulunan: ${hamSecenekler.length}).`,
      });
      return;
    }

    const eslesenSecenek = hamSecenekler.find((s) => s === dogruCevapHam);
    if (!eslesenSecenek) {
      hatalar.push({
        satir,
        sebep: 'dogruCevap değeri secenekler içindeki 4 seçenekten biriyle birebir aynı değil.',
      });
      return;
    }

    if (zorlukHam !== 'kolay' && zorlukHam !== 'orta' && zorlukHam !== 'zor') {
      hatalar.push({
        satir,
        sebep: `zorluk değeri yalnızca "kolay", "orta" veya "zor" olabilir (gelen: "${String(obj.zorluk)}").`,
      });
      return;
    }

    const konuEtiketi =
      typeof obj.konuEtiketi === 'string' && obj.konuEtiketi.trim()
        ? obj.konuEtiketi.trim()
        : 'İçe Aktarılan';

    const sinifSeviyesi =
      typeof obj.sinifSeviyesi === 'string' && obj.sinifSeviyesi.trim()
        ? obj.sinifSeviyesi.trim()
        : 'Genel / Karma';

    const gecerliKayit: HamSoru = {
      soru,
      secenekler: [
        hamSecenekler[0],
        hamSecenekler[1],
        hamSecenekler[2],
        hamSecenekler[3],
      ],
      dogruCevap: eslesenSecenek,
      aciklama,
      zorluk: zorlukHam as ZorlukSeviyesi,
      belgedekiYeri,
    };

    gecerliler.push({
      ...gecerliKayit,
      tempId: `imp-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
      konuEtiketi,
      sinifSeviyesi,
      onaylandi: false,
    });
  });

  return { gecerliler, hatalar };
}
