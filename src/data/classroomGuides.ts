/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ClassroomQuestionGuide {
  deskIndex: number;
  name: string;
  side: string;
  directionHint: string;
  deskPosition: [number, number, number];
}

const SOLO_GUIDES: ClassroomQuestionGuide[] = [
  {
    deskIndex: 0,
    name: 'KELAS XI RPL 1',
    side: 'Sebelah Kiri (Barat)',
    directionHint: 'Dari titik awal Utara, masuk pintu pertama di sebelah KIRI koridor.',
    deskPosition: [-11.5, 0, 7.8],
  },
  {
    deskIndex: 1,
    name: 'KELAS XI TKJ 1',
    side: 'Sebelah Kanan (Timur)',
    directionHint: 'Dari titik awal Utara, masuk pintu pertama di sebelah KANAN koridor.',
    deskPosition: [7.5, 0, 7.8],
  },
  {
    deskIndex: 2,
    name: 'KELAS XI TKJ 2',
    side: 'Sebelah Kanan (Timur)',
    directionHint: 'Jalan lurus melewati ruang depan, masuk pintu kedua di sebelah KANAN.',
    deskPosition: [7.5, 0, -12.2],
  },
  {
    deskIndex: 3,
    name: 'KELAS XI MM 1 (DKV)',
    side: 'Sebelah Kiri (Barat)',
    directionHint: 'Lewati area mading/piala di tengah koridor, masuk pintu di sebelah KIRI.',
    deskPosition: [-11.5, 0, -32.2],
  },
  {
    deskIndex: 4,
    name: 'LAB KOMPUTER & PAI',
    side: 'Sebelah Kiri (Barat)',
    directionHint: 'Terus mendekati ujung selatan (dekat tangga), masuk pintu sebelah KIRI.',
    deskPosition: [-11.5, 0, -52.2],
  },
];

const MULTI_GUIDES_BY_FLOOR: Record<number, ClassroomQuestionGuide[]> = {
  4: [
    {
      deskIndex: 0,
      name: 'Lab Jaringan & Cloud',
      side: 'Sayap Barat (Belok Utara)',
      directionHint: 'Masuk lorong Sayap Barat ke ujung barat, lalu belok kanan/UTARA.',
      deskPosition: [-26.2, 0, -4.0],
    },
    {
      deskIndex: 1,
      name: 'Lab Server & SIJA',
      side: 'Sayap Barat (Belok Selatan)',
      directionHint: 'Masuk lorong Sayap Barat ke ujung barat, lalu belok kiri/SELATAN.',
      deskPosition: [-29.8, 0, -24.0],
    },
    {
      deskIndex: 2,
      name: 'Lab Multimedia & Audio',
      side: 'Sayap Timur (Belok Utara)',
      directionHint: 'Menyusuri koridor tengah lalu masuk Sayap Timur, belok kiri/UTARA di ujung.',
      deskPosition: [29.8, 0, -34.0],
    },
    {
      deskIndex: 3,
      name: 'Lab Desain & Animasi',
      side: 'Sayap Timur (Belok Selatan)',
      directionHint: 'Masuk Sayap Timur ke ujung timur, lalu belok kanan/SELATAN.',
      deskPosition: [26.2, 0, -54.0],
    },
    {
      deskIndex: 4,
      name: 'Ruang PAI & Karakter',
      side: 'Koridor Utara (Kiri)',
      directionHint: 'Tepat di sebelah KIRI tepat setelah turun/mulai dari titik Spawn Utara.',
      deskPosition: [-11.5, 0, 7.8],
    },
  ],
  3: [
    {
      deskIndex: 0,
      name: 'XI MM 1 (Animasi 3D)',
      side: 'Koridor Barat (Depan)',
      directionHint: 'Ambil jalur atrium sisi BARAT (Kiri), masuk pintu kelas pertama.',
      deskPosition: [-27.0, 0, -10.2],
    },
    {
      deskIndex: 1,
      name: 'XI MM 2 (Broadcasting)',
      side: 'Koridor Barat (Belakang)',
      directionHint: 'Terus ke selatan sepanjang sisi BARAT (Kiri), masuk pintu kelas kedua.',
      deskPosition: [-27.0, 0, -46.2],
    },
    {
      deskIndex: 2,
      name: 'XI DKV 1 (Ilustrasi)',
      side: 'Koridor Timur (Depan)',
      directionHint: 'Ambil jalur atrium sisi TIMUR (Kanan), masuk pintu kelas pertama.',
      deskPosition: [27.0, 0, -10.2],
    },
    {
      deskIndex: 3,
      name: 'XI DKV 2 (Tipografi)',
      side: 'Koridor Timur (Belakang)',
      directionHint: 'Terus ke selatan sepanjang sisi TIMUR (Kanan), masuk pintu kelas kedua.',
      deskPosition: [27.0, 0, -46.2],
    },
    {
      deskIndex: 4,
      name: 'Paviliun Tengah (Skywalk)',
      side: 'Jembatan Tengah Atrium',
      directionHint: 'Berada langsung di tengah jembatan Skywalk yang membelah taman atrium!',
      deskPosition: [0, 0, -30],
    },
  ],
  2: [
    {
      deskIndex: 0,
      name: 'Perpustakaan SMK',
      side: 'Sayap Barat (Ruang 1)',
      directionHint: 'Belok ke lorong Barat lalu ke selatan; masuk pintu pertama sebelah KANAN.',
      deskPosition: [-30.0, 0, -8.2],
    },
    {
      deskIndex: 1,
      name: 'Ruang Audio Visual',
      side: 'Sudut Barat (Ruang 2)',
      directionHint: 'Terus menuju tikungan jembatan tengah; pintu kedua sebelah KANAN.',
      deskPosition: [-30.0, 0, -23.2],
    },
    {
      deskIndex: 2,
      name: 'Meja Jembatan Tengah',
      side: 'Tengah Jembatan Labirin',
      directionHint: 'Tepat di tengah jembatan penghubung lorong Barat menuju lorong Timur!',
      deskPosition: [0, 0, -30],
    },
    {
      deskIndex: 3,
      name: 'Ruang BK (Konseling)',
      side: 'Sayap Timur (Ruang 1)',
      directionHint: 'Seberangi jembatan tengah ke Timur lalu ke selatan; pintu pertama KIRI.',
      deskPosition: [30.0, 0, -36.2],
    },
    {
      deskIndex: 4,
      name: 'Sekretariat OSIS & MPK',
      side: 'Sayap Timur (Ruang 2)',
      directionHint: 'Lanjutkan menyusuri lorong Timur; pintu kedua sebelum belokan ke tangga.',
      deskPosition: [30.0, 0, -50.2],
    },
  ],
};

export function getFloorClassroomGuides(
  floor: number,
  isMultiplayer: boolean
): ClassroomQuestionGuide[] {
  if (floor <= 1) return [];
  if (!isMultiplayer) return SOLO_GUIDES;
  return MULTI_GUIDES_BY_FLOOR[floor] || SOLO_GUIDES;
}
