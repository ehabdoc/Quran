import type { HizbMeta, JuzMeta, ReciterInfo, SurahMeta } from '../types/quran';

export const TOTAL_PAGES = 604;

export const SURAHS: SurahMeta[] = [
  { id: 1, name: 'الفاتحة', versesCount: 7, startPage: 1, endPage: 1, revelationPlace: 'makkah' },
  { id: 2, name: 'البقرة', versesCount: 286, startPage: 2, endPage: 49, revelationPlace: 'madinah' },
  { id: 3, name: 'آل عمران', versesCount: 200, startPage: 50, endPage: 76, revelationPlace: 'madinah' },
  { id: 4, name: 'النساء', versesCount: 176, startPage: 77, endPage: 106, revelationPlace: 'madinah' },
  { id: 5, name: 'المائدة', versesCount: 120, startPage: 106, endPage: 127, revelationPlace: 'madinah' },
  { id: 6, name: 'الأنعام', versesCount: 165, startPage: 128, endPage: 150, revelationPlace: 'makkah' },
  { id: 7, name: 'الأعراف', versesCount: 206, startPage: 151, endPage: 176, revelationPlace: 'makkah' },
  { id: 8, name: 'الأنفال', versesCount: 75, startPage: 177, endPage: 186, revelationPlace: 'madinah' },
  { id: 9, name: 'التوبة', versesCount: 129, startPage: 187, endPage: 207, revelationPlace: 'madinah' },
  { id: 10, name: 'يونس', versesCount: 109, startPage: 208, endPage: 221, revelationPlace: 'makkah' },
  { id: 11, name: 'هود', versesCount: 123, startPage: 221, endPage: 235, revelationPlace: 'makkah' },
  { id: 12, name: 'يوسف', versesCount: 111, startPage: 235, endPage: 248, revelationPlace: 'makkah' },
  { id: 13, name: 'الرعد', versesCount: 43, startPage: 249, endPage: 255, revelationPlace: 'madinah' },
  { id: 14, name: 'ابراهيم', versesCount: 52, startPage: 255, endPage: 261, revelationPlace: 'makkah' },
  { id: 15, name: 'الحجر', versesCount: 99, startPage: 262, endPage: 267, revelationPlace: 'makkah' },
  { id: 16, name: 'النحل', versesCount: 128, startPage: 267, endPage: 281, revelationPlace: 'makkah' },
  { id: 17, name: 'الإسراء', versesCount: 111, startPage: 282, endPage: 293, revelationPlace: 'makkah' },
  { id: 18, name: 'الكهف', versesCount: 110, startPage: 293, endPage: 304, revelationPlace: 'makkah' },
  { id: 19, name: 'مريم', versesCount: 98, startPage: 305, endPage: 312, revelationPlace: 'makkah' },
  { id: 20, name: 'طه', versesCount: 135, startPage: 312, endPage: 321, revelationPlace: 'makkah' },
  { id: 21, name: 'الأنبياء', versesCount: 112, startPage: 322, endPage: 331, revelationPlace: 'makkah' },
  { id: 22, name: 'الحج', versesCount: 78, startPage: 332, endPage: 341, revelationPlace: 'madinah' },
  { id: 23, name: 'المؤمنون', versesCount: 118, startPage: 342, endPage: 349, revelationPlace: 'makkah' },
  { id: 24, name: 'النور', versesCount: 64, startPage: 350, endPage: 359, revelationPlace: 'madinah' },
  { id: 25, name: 'الفرقان', versesCount: 77, startPage: 359, endPage: 366, revelationPlace: 'makkah' },
  { id: 26, name: 'الشعراء', versesCount: 227, startPage: 367, endPage: 376, revelationPlace: 'makkah' },
  { id: 27, name: 'النمل', versesCount: 93, startPage: 377, endPage: 385, revelationPlace: 'makkah' },
  { id: 28, name: 'القصص', versesCount: 88, startPage: 385, endPage: 396, revelationPlace: 'makkah' },
  { id: 29, name: 'العنكبوت', versesCount: 69, startPage: 396, endPage: 404, revelationPlace: 'makkah' },
  { id: 30, name: 'الروم', versesCount: 60, startPage: 404, endPage: 410, revelationPlace: 'makkah' },
  { id: 31, name: 'لقمان', versesCount: 34, startPage: 411, endPage: 414, revelationPlace: 'makkah' },
  { id: 32, name: 'السجدة', versesCount: 30, startPage: 415, endPage: 417, revelationPlace: 'makkah' },
  { id: 33, name: 'الأحزاب', versesCount: 73, startPage: 418, endPage: 427, revelationPlace: 'madinah' },
  { id: 34, name: 'سبإ', versesCount: 54, startPage: 428, endPage: 434, revelationPlace: 'makkah' },
  { id: 35, name: 'فاطر', versesCount: 45, startPage: 434, endPage: 440, revelationPlace: 'makkah' },
  { id: 36, name: 'يس', versesCount: 83, startPage: 440, endPage: 445, revelationPlace: 'makkah' },
  { id: 37, name: 'الصافات', versesCount: 182, startPage: 446, endPage: 452, revelationPlace: 'makkah' },
  { id: 38, name: 'ص', versesCount: 88, startPage: 453, endPage: 458, revelationPlace: 'makkah' },
  { id: 39, name: 'الزمر', versesCount: 75, startPage: 458, endPage: 467, revelationPlace: 'makkah' },
  { id: 40, name: 'غافر', versesCount: 85, startPage: 467, endPage: 476, revelationPlace: 'makkah' },
  { id: 41, name: 'فصلت', versesCount: 54, startPage: 477, endPage: 482, revelationPlace: 'makkah' },
  { id: 42, name: 'الشورى', versesCount: 53, startPage: 483, endPage: 489, revelationPlace: 'makkah' },
  { id: 43, name: 'الزخرف', versesCount: 89, startPage: 489, endPage: 495, revelationPlace: 'makkah' },
  { id: 44, name: 'الدخان', versesCount: 59, startPage: 496, endPage: 498, revelationPlace: 'makkah' },
  { id: 45, name: 'الجاثية', versesCount: 37, startPage: 499, endPage: 502, revelationPlace: 'makkah' },
  { id: 46, name: 'الأحقاف', versesCount: 35, startPage: 502, endPage: 506, revelationPlace: 'makkah' },
  { id: 47, name: 'محمد', versesCount: 38, startPage: 507, endPage: 510, revelationPlace: 'madinah' },
  { id: 48, name: 'الفتح', versesCount: 29, startPage: 511, endPage: 515, revelationPlace: 'madinah' },
  { id: 49, name: 'الحجرات', versesCount: 18, startPage: 515, endPage: 517, revelationPlace: 'madinah' },
  { id: 50, name: 'ق', versesCount: 45, startPage: 518, endPage: 520, revelationPlace: 'makkah' },
  { id: 51, name: 'الذاريات', versesCount: 60, startPage: 520, endPage: 523, revelationPlace: 'makkah' },
  { id: 52, name: 'الطور', versesCount: 49, startPage: 523, endPage: 525, revelationPlace: 'makkah' },
  { id: 53, name: 'النجم', versesCount: 62, startPage: 526, endPage: 528, revelationPlace: 'makkah' },
  { id: 54, name: 'القمر', versesCount: 55, startPage: 528, endPage: 531, revelationPlace: 'makkah' },
  { id: 55, name: 'الرحمن', versesCount: 78, startPage: 531, endPage: 534, revelationPlace: 'madinah' },
  { id: 56, name: 'الواقعة', versesCount: 96, startPage: 534, endPage: 537, revelationPlace: 'makkah' },
  { id: 57, name: 'الحديد', versesCount: 29, startPage: 537, endPage: 541, revelationPlace: 'madinah' },
  { id: 58, name: 'المجادلة', versesCount: 22, startPage: 542, endPage: 545, revelationPlace: 'madinah' },
  { id: 59, name: 'الحشر', versesCount: 24, startPage: 545, endPage: 548, revelationPlace: 'madinah' },
  { id: 60, name: 'الممتحنة', versesCount: 13, startPage: 549, endPage: 551, revelationPlace: 'madinah' },
  { id: 61, name: 'الصف', versesCount: 14, startPage: 551, endPage: 552, revelationPlace: 'madinah' },
  { id: 62, name: 'الجمعة', versesCount: 11, startPage: 553, endPage: 554, revelationPlace: 'madinah' },
  { id: 63, name: 'المنافقون', versesCount: 11, startPage: 554, endPage: 555, revelationPlace: 'madinah' },
  { id: 64, name: 'التغابن', versesCount: 18, startPage: 556, endPage: 557, revelationPlace: 'madinah' },
  { id: 65, name: 'الطلاق', versesCount: 12, startPage: 558, endPage: 559, revelationPlace: 'madinah' },
  { id: 66, name: 'التحريم', versesCount: 12, startPage: 560, endPage: 561, revelationPlace: 'madinah' },
  { id: 67, name: 'الملك', versesCount: 30, startPage: 562, endPage: 564, revelationPlace: 'makkah' },
  { id: 68, name: 'القلم', versesCount: 52, startPage: 564, endPage: 566, revelationPlace: 'makkah' },
  { id: 69, name: 'الحاقة', versesCount: 52, startPage: 566, endPage: 568, revelationPlace: 'makkah' },
  { id: 70, name: 'المعارج', versesCount: 44, startPage: 568, endPage: 570, revelationPlace: 'makkah' },
  { id: 71, name: 'نوح', versesCount: 28, startPage: 570, endPage: 571, revelationPlace: 'makkah' },
  { id: 72, name: 'الجن', versesCount: 28, startPage: 572, endPage: 573, revelationPlace: 'makkah' },
  { id: 73, name: 'المزمل', versesCount: 20, startPage: 574, endPage: 575, revelationPlace: 'makkah' },
  { id: 74, name: 'المدثر', versesCount: 56, startPage: 575, endPage: 577, revelationPlace: 'makkah' },
  { id: 75, name: 'القيامة', versesCount: 40, startPage: 577, endPage: 578, revelationPlace: 'makkah' },
  { id: 76, name: 'الانسان', versesCount: 31, startPage: 578, endPage: 580, revelationPlace: 'madinah' },
  { id: 77, name: 'المرسلات', versesCount: 50, startPage: 580, endPage: 581, revelationPlace: 'makkah' },
  { id: 78, name: 'النبإ', versesCount: 40, startPage: 582, endPage: 583, revelationPlace: 'makkah' },
  { id: 79, name: 'النازعات', versesCount: 46, startPage: 583, endPage: 584, revelationPlace: 'makkah' },
  { id: 80, name: 'عبس', versesCount: 42, startPage: 585, endPage: 585, revelationPlace: 'makkah' },
  { id: 81, name: 'التكوير', versesCount: 29, startPage: 586, endPage: 586, revelationPlace: 'makkah' },
  { id: 82, name: 'الإنفطار', versesCount: 19, startPage: 587, endPage: 587, revelationPlace: 'makkah' },
  { id: 83, name: 'المطففين', versesCount: 36, startPage: 587, endPage: 589, revelationPlace: 'makkah' },
  { id: 84, name: 'الإنشقاق', versesCount: 25, startPage: 589, endPage: 589, revelationPlace: 'makkah' },
  { id: 85, name: 'البروج', versesCount: 22, startPage: 590, endPage: 590, revelationPlace: 'makkah' },
  { id: 86, name: 'الطارق', versesCount: 17, startPage: 591, endPage: 591, revelationPlace: 'makkah' },
  { id: 87, name: 'الأعلى', versesCount: 19, startPage: 591, endPage: 592, revelationPlace: 'makkah' },
  { id: 88, name: 'الغاشية', versesCount: 26, startPage: 592, endPage: 592, revelationPlace: 'makkah' },
  { id: 89, name: 'الفجر', versesCount: 30, startPage: 593, endPage: 594, revelationPlace: 'makkah' },
  { id: 90, name: 'البلد', versesCount: 20, startPage: 594, endPage: 594, revelationPlace: 'makkah' },
  { id: 91, name: 'الشمس', versesCount: 15, startPage: 595, endPage: 595, revelationPlace: 'makkah' },
  { id: 92, name: 'الليل', versesCount: 21, startPage: 595, endPage: 596, revelationPlace: 'makkah' },
  { id: 93, name: 'الضحى', versesCount: 11, startPage: 596, endPage: 596, revelationPlace: 'makkah' },
  { id: 94, name: 'الشرح', versesCount: 8, startPage: 596, endPage: 596, revelationPlace: 'makkah' },
  { id: 95, name: 'التين', versesCount: 8, startPage: 597, endPage: 597, revelationPlace: 'makkah' },
  { id: 96, name: 'العلق', versesCount: 19, startPage: 597, endPage: 597, revelationPlace: 'makkah' },
  { id: 97, name: 'القدر', versesCount: 5, startPage: 598, endPage: 598, revelationPlace: 'makkah' },
  { id: 98, name: 'البينة', versesCount: 8, startPage: 598, endPage: 599, revelationPlace: 'madinah' },
  { id: 99, name: 'الزلزلة', versesCount: 8, startPage: 599, endPage: 599, revelationPlace: 'madinah' },
  { id: 100, name: 'العاديات', versesCount: 11, startPage: 599, endPage: 600, revelationPlace: 'makkah' },
  { id: 101, name: 'القارعة', versesCount: 11, startPage: 600, endPage: 600, revelationPlace: 'makkah' },
  { id: 102, name: 'التكاثر', versesCount: 8, startPage: 600, endPage: 600, revelationPlace: 'makkah' },
  { id: 103, name: 'العصر', versesCount: 3, startPage: 601, endPage: 601, revelationPlace: 'makkah' },
  { id: 104, name: 'الهمزة', versesCount: 9, startPage: 601, endPage: 601, revelationPlace: 'makkah' },
  { id: 105, name: 'الفيل', versesCount: 5, startPage: 601, endPage: 601, revelationPlace: 'makkah' },
  { id: 106, name: 'قريش', versesCount: 4, startPage: 602, endPage: 602, revelationPlace: 'makkah' },
  { id: 107, name: 'الماعون', versesCount: 7, startPage: 602, endPage: 602, revelationPlace: 'makkah' },
  { id: 108, name: 'الكوثر', versesCount: 3, startPage: 602, endPage: 602, revelationPlace: 'makkah' },
  { id: 109, name: 'الكافرون', versesCount: 6, startPage: 603, endPage: 603, revelationPlace: 'makkah' },
  { id: 110, name: 'النصر', versesCount: 3, startPage: 603, endPage: 603, revelationPlace: 'madinah' },
  { id: 111, name: 'المسد', versesCount: 5, startPage: 603, endPage: 603, revelationPlace: 'makkah' },
  { id: 112, name: 'الإخلاص', versesCount: 4, startPage: 604, endPage: 604, revelationPlace: 'makkah' },
  { id: 113, name: 'الفلق', versesCount: 5, startPage: 604, endPage: 604, revelationPlace: 'makkah' },
  { id: 114, name: 'الناس', versesCount: 6, startPage: 604, endPage: 604, revelationPlace: 'makkah' },
];

export const JUZS: JuzMeta[] = [
  { id: 1, startSurah: 1, startVerse: 1, startPage: 1 },
  { id: 2, startSurah: 2, startVerse: 142, startPage: 22 },
  { id: 3, startSurah: 2, startVerse: 253, startPage: 42 },
  { id: 4, startSurah: 3, startVerse: 93, startPage: 62 },
  { id: 5, startSurah: 4, startVerse: 24, startPage: 82 },
  { id: 6, startSurah: 4, startVerse: 148, startPage: 102 },
  { id: 7, startSurah: 5, startVerse: 82, startPage: 121 },
  { id: 8, startSurah: 6, startVerse: 111, startPage: 142 },
  { id: 9, startSurah: 7, startVerse: 88, startPage: 162 },
  { id: 10, startSurah: 8, startVerse: 41, startPage: 182 },
  { id: 11, startSurah: 9, startVerse: 93, startPage: 201 },
  { id: 12, startSurah: 11, startVerse: 6, startPage: 222 },
  { id: 13, startSurah: 12, startVerse: 53, startPage: 242 },
  { id: 14, startSurah: 15, startVerse: 1, startPage: 262 },
  { id: 15, startSurah: 17, startVerse: 1, startPage: 282 },
  { id: 16, startSurah: 18, startVerse: 75, startPage: 302 },
  { id: 17, startSurah: 21, startVerse: 1, startPage: 322 },
  { id: 18, startSurah: 23, startVerse: 1, startPage: 342 },
  { id: 19, startSurah: 25, startVerse: 21, startPage: 362 },
  { id: 20, startSurah: 27, startVerse: 56, startPage: 382 },
  { id: 21, startSurah: 29, startVerse: 46, startPage: 402 },
  { id: 22, startSurah: 33, startVerse: 31, startPage: 422 },
  { id: 23, startSurah: 36, startVerse: 28, startPage: 442 },
  { id: 24, startSurah: 39, startVerse: 32, startPage: 462 },
  { id: 25, startSurah: 41, startVerse: 47, startPage: 482 },
  { id: 26, startSurah: 46, startVerse: 1, startPage: 502 },
  { id: 27, startSurah: 51, startVerse: 31, startPage: 522 },
  { id: 28, startSurah: 58, startVerse: 1, startPage: 542 },
  { id: 29, startSurah: 67, startVerse: 1, startPage: 562 },
  { id: 30, startSurah: 78, startVerse: 1, startPage: 582 },
];

export const HIZBS: HizbMeta[] = [
  { id: 1, juzId: 1, startSurah: 1, startVerse: 1, startPage: 1 },
  { id: 2, juzId: 1, startSurah: 2, startVerse: 75, startPage: 11 },
  { id: 3, juzId: 2, startSurah: 2, startVerse: 142, startPage: 22 },
  { id: 4, juzId: 2, startSurah: 2, startVerse: 203, startPage: 32 },
  { id: 5, juzId: 3, startSurah: 2, startVerse: 253, startPage: 42 },
  { id: 6, juzId: 3, startSurah: 3, startVerse: 15, startPage: 51 },
  { id: 7, juzId: 4, startSurah: 3, startVerse: 93, startPage: 62 },
  { id: 8, juzId: 4, startSurah: 3, startVerse: 171, startPage: 72 },
  { id: 9, juzId: 5, startSurah: 4, startVerse: 24, startPage: 82 },
  { id: 10, juzId: 5, startSurah: 4, startVerse: 88, startPage: 92 },
  { id: 11, juzId: 6, startSurah: 4, startVerse: 148, startPage: 102 },
  { id: 12, juzId: 6, startSurah: 5, startVerse: 27, startPage: 112 },
  { id: 13, juzId: 7, startSurah: 5, startVerse: 82, startPage: 121 },
  { id: 14, juzId: 7, startSurah: 6, startVerse: 36, startPage: 132 },
  { id: 15, juzId: 8, startSurah: 6, startVerse: 111, startPage: 142 },
  { id: 16, juzId: 8, startSurah: 7, startVerse: 1, startPage: 151 },
  { id: 17, juzId: 9, startSurah: 7, startVerse: 88, startPage: 162 },
  { id: 18, juzId: 9, startSurah: 7, startVerse: 171, startPage: 173 },
  { id: 19, juzId: 10, startSurah: 8, startVerse: 41, startPage: 182 },
  { id: 20, juzId: 10, startSurah: 9, startVerse: 34, startPage: 192 },
  { id: 21, juzId: 11, startSurah: 9, startVerse: 93, startPage: 201 },
  { id: 22, juzId: 11, startSurah: 10, startVerse: 26, startPage: 212 },
  { id: 23, juzId: 12, startSurah: 11, startVerse: 6, startPage: 222 },
  { id: 24, juzId: 12, startSurah: 11, startVerse: 84, startPage: 231 },
  { id: 25, juzId: 13, startSurah: 12, startVerse: 53, startPage: 242 },
  { id: 26, juzId: 13, startSurah: 13, startVerse: 19, startPage: 252 },
  { id: 27, juzId: 14, startSurah: 15, startVerse: 1, startPage: 262 },
  { id: 28, juzId: 14, startSurah: 16, startVerse: 51, startPage: 272 },
  { id: 29, juzId: 15, startSurah: 17, startVerse: 1, startPage: 282 },
  { id: 30, juzId: 15, startSurah: 17, startVerse: 99, startPage: 292 },
  { id: 31, juzId: 16, startSurah: 18, startVerse: 75, startPage: 302 },
  { id: 32, juzId: 16, startSurah: 20, startVerse: 1, startPage: 312 },
  { id: 33, juzId: 17, startSurah: 21, startVerse: 1, startPage: 322 },
  { id: 34, juzId: 17, startSurah: 22, startVerse: 1, startPage: 332 },
  { id: 35, juzId: 18, startSurah: 23, startVerse: 1, startPage: 342 },
  { id: 36, juzId: 18, startSurah: 24, startVerse: 21, startPage: 352 },
  { id: 37, juzId: 19, startSurah: 25, startVerse: 21, startPage: 362 },
  { id: 38, juzId: 19, startSurah: 26, startVerse: 111, startPage: 371 },
  { id: 39, juzId: 20, startSurah: 27, startVerse: 56, startPage: 382 },
  { id: 40, juzId: 20, startSurah: 28, startVerse: 51, startPage: 392 },
  { id: 41, juzId: 21, startSurah: 29, startVerse: 46, startPage: 402 },
  { id: 42, juzId: 21, startSurah: 31, startVerse: 22, startPage: 413 },
  { id: 43, juzId: 22, startSurah: 33, startVerse: 31, startPage: 422 },
  { id: 44, juzId: 22, startSurah: 34, startVerse: 24, startPage: 431 },
  { id: 45, juzId: 23, startSurah: 36, startVerse: 28, startPage: 442 },
  { id: 46, juzId: 23, startSurah: 37, startVerse: 145, startPage: 451 },
  { id: 47, juzId: 24, startSurah: 39, startVerse: 32, startPage: 462 },
  { id: 48, juzId: 24, startSurah: 40, startVerse: 41, startPage: 472 },
  { id: 49, juzId: 25, startSurah: 41, startVerse: 47, startPage: 482 },
  { id: 50, juzId: 25, startSurah: 43, startVerse: 24, startPage: 491 },
  { id: 51, juzId: 26, startSurah: 46, startVerse: 1, startPage: 502 },
  { id: 52, juzId: 26, startSurah: 48, startVerse: 18, startPage: 513 },
  { id: 53, juzId: 27, startSurah: 51, startVerse: 31, startPage: 522 },
  { id: 54, juzId: 27, startSurah: 55, startVerse: 1, startPage: 531 },
  { id: 55, juzId: 28, startSurah: 58, startVerse: 1, startPage: 542 },
  { id: 56, juzId: 28, startSurah: 62, startVerse: 1, startPage: 553 },
  { id: 57, juzId: 29, startSurah: 67, startVerse: 1, startPage: 562 },
  { id: 58, juzId: 29, startSurah: 72, startVerse: 1, startPage: 572 },
  { id: 59, juzId: 30, startSurah: 78, startVerse: 1, startPage: 582 },
  { id: 60, juzId: 30, startSurah: 87, startVerse: 1, startPage: 591 },
];

export const RECITERS: ReciterInfo[] = [
  {
    id: 'abdulbasit-mujawwad',
    name: 'عبد الباسط عبد الصمد',
    style: 'مجود',
    riwayah: 'حفص عن عاصم',
    capability: 'verse-synced',
  },
  {
    id: 'abdulbasit-murattal',
    name: 'عبد الباسط عبد الصمد',
    style: 'مرتل',
    riwayah: 'حفص عن عاصم',
    capability: 'verse-synced',
  },
  {
    id: 'shuraim',
    name: 'سعود الشريم',
    style: 'مرتل',
    riwayah: 'حفص عن عاصم',
    capability: 'verse-synced',
  },
  {
    id: 'alzain',
    name: 'الزين محمد أحمد',
    style: 'مرتل',
    riwayah: 'حفص عن عاصم',
    capability: 'verse-synced',
  },
  {
    id: 'noreen',
    name: 'نورين محمد صديق',
    style: 'مرتل',
    riwayah: 'الدوري عن أبي عمرو',
    capability: 'surah-only',
    note: 'بث السورة كاملة فقط · بدون تمييز أو تكرار آيات',
  },
];

export function getSurahById(id: number): SurahMeta {
  return SURAHS.find((s) => s.id === id) ?? SURAHS[0];
}

export function getReciterById(id: string): ReciterInfo {
  return RECITERS.find((r) => r.id === id) ?? RECITERS[1];
}

export function getSurahForPage(page: number): SurahMeta {
  let matched = SURAHS[0];
  for (const s of SURAHS) {
    if (s.startPage <= page) {
      matched = s;
    } else {
      break;
    }
  }
  return matched;
}

export function getJuzForPage(page: number): JuzMeta {
  let matched = JUZS[0];
  for (const j of JUZS) {
    if (j.startPage <= page) {
      matched = j;
    } else {
      break;
    }
  }
  return matched;
}

export function getHizbForPage(page: number): HizbMeta {
  let matched = HIZBS[0];
  for (const h of HIZBS) {
    if (h.startPage <= page) {
      matched = h;
    } else {
      break;
    }
  }
  return matched;
}
