import type { QuickTopic } from '../types/chat';

export const QUICK_TOPICS: readonly QuickTopic[] = [
  {
    id: 'aqidah',
    number: '01',
    label: 'Aqidah',
    subtitle: 'Tauhid, rukun iman, dan menjaga kemurnian keyakinan',
    starterQuestion:
      'Bagaimana cara menjaga kemurnian tauhid dalam kehidupan sehari-hari dan apa saja hal yang dapat merusak aqidah seorang muslim?',
  },
  {
    id: 'fiqih-ibadah',
    number: '02',
    label: 'Fiqih Ibadah',
    subtitle: 'Thaharah, shalat, puasa, zakat, dan dzikir sesuai sunnah',
    starterQuestion:
      'Bagaimana tata cara menjaga kekhusyukan shalat sesuai tuntunan Rasulullah Shallallahu \'alaihi wa sallam serta hal-hal yang perlu diperhatikan saat shalat?',
  },
  {
    id: 'parenting-islami',
    number: '03',
    label: 'Parenting Islami',
    subtitle: 'Mendidik anak dengan tauhid, adab, dan teladan lembut',
    starterQuestion:
      'Bagaimana tuntunan Islam dalam mendidik anak sejak usia dini agar mencintai Allah Subhanahu wa Ta\'ala, Al-Qur\'an, dan berbakti kepada orang tua?',
  },
  {
    id: 'sirah-nabawiyah',
    number: '04',
    label: 'Sirah Nabawiyah',
    subtitle: 'Keteladanan perjalanan hidup Nabi dan para sahabat',
    starterQuestion:
      'Apa pelajaran utama dari kesabaran dan kelembutan dakwah Rasulullah Shallallahu \'alaihi wa sallam pada periode Makkah yang bisa kita teladani hari ini?',
  },
  {
    id: 'muamalah-harta',
    number: '05',
    label: 'Muamalah & Harta',
    subtitle: 'Jual beli halal, keberkahan rezeki, dan menjauhi riba',
    starterQuestion:
      'Apa saja prinsip dasar jual beli yang halal dalam Islam dan bagaimana cara menghindari riba serta gharar dalam transaksi sehari-hari?',
  },
  {
    id: 'adab-keluarga',
    number: '06',
    label: 'Adab & Keluarga',
    subtitle: 'Akhlak mulia, birrul walidain, dan sakinah berumah tangga',
    starterQuestion:
      'Bagaimana tuntunan adab dalam membangun keharmonisan rumah tangga serta hak dan kewajiban suami istri menurut Al-Qur\'an dan As-Sunnah?',
  },
] as const;

export const FOOTER_DISCLAIMER =
  "Jawaban ini adalah rangkuman dari situs rujukan ilmiah. Untuk persoalan pribadi, keluarga, atau waris yang spesifik, silakan berkonsultasi langsung kepada ustadz atau ulama Ahlus Sunnah wal Jama'ah.";
