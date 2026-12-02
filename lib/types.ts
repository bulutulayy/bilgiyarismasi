export type ZorlukSeviyesi = 'kolay' | 'orta' | 'zor';

export interface HamSoru {
  soru: string;
  secenekler: [string, string, string, string];
  dogruCevap: string;
  aciklama: string;
  zorluk: ZorlukSeviyesi;
  belgedekiYeri: string;
}

export interface IncelemeSorusu extends HamSoru {
  tempId: string;
  konuEtiketi: string;
  sinifSeviyesi: string;
  onaylandi: boolean;
}

export interface BankaSorusu extends HamSoru {
  id: string;
  konuEtiketi: string;
  sinifSeviyesi: string;
  olusturmaTarihi: string;
}

export type AktifBolum = 'cikar' | 'banka' | 'yedekleme' | 'yarisma';

export const SINIF_SEVIYELERI = [
  'İlkokul (1-4. Sınıf)',
  '5. Sınıf',
  '6. Sınıf',
  '7. Sınıf',
  '8. Sınıf',
  '9. Sınıf',
  '10. Sınıf',
  '11. Sınıf',
  '12. Sınıf',
  'Genel / Karma',
] as const;

export const ZORLUK_ETIKETLERI: Record<ZorlukSeviyesi, string> = {
  kolay: 'Kolay',
  orta: 'Orta',
  zor: 'Zor',
};
