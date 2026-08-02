/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Language } from '../lib/translations';

export interface ChapterSegment {
  index: number;
  title: string;
  startPage: number;
  endPage: number;
}

export function detectChapters(
  pagesList: { pageNumber: number; objectUrl?: string; name: string }[],
  manhwaId: string,
  lang: Language,
  chapterNames?: Record<string, string>,
  chapterIndexes?: Record<string, number>,
  includePagesWithChapters = true
): {
  pagesWithChapters: {
    pageNumber: number;
    objectUrl?: string;
    name: string;
    chapterIndex: number;
    chapterTitle: string;
    isChapterStart: boolean;
  }[];
  chaptersList: ChapterSegment[];
} {
  const chaptersList: ChapterSegment[] = [];

  // Real ZIP/Folder archives sorting & folder/regex chapter analysis (includes sample layouts)
  const pageGroups = pagesList.map((page) => {
    if (manhwaId === 'sample-system-renegade' || manhwaId === 'sample-renegade') {
      if (page.pageNumber <= 3) {
        return {
          ...page,
          groupIdentifier: 'CHAPTER_1',
          parsedName: lang === 'id' ? 'Bab 1: Kebangkitan Kembali' : 'Chapter 1: The Awakening',
        };
      } else if (page.pageNumber <= 6) {
        return {
          ...page,
          groupIdentifier: 'CHAPTER_2',
          parsedName: lang === 'id' ? 'Bab 2: Tahap Satu Kesadaran' : 'Chapter 2: First Stage of Consciousness',
        };
      }
    } else if (manhwaId === 'sample-necromancer') {
      if (page.pageNumber <= 3) {
        return {
          ...page,
          groupIdentifier: 'CHAPTER_1',
          parsedName: lang === 'id' ? 'Bab 1: Kebangkitan Bayangan' : 'Chapter 1: Shadow Awakening',
        };
      } else if (page.pageNumber <= 6) {
        return {
          ...page,
          groupIdentifier: 'CHAPTER_2',
          parsedName: lang === 'id' ? 'Bab 2: Sensasi Kekuatan Gelap' : 'Chapter 2: Sensation of Dark Power',
        };
      }
    } else if (manhwaId === 'sample-healer') {
      if (page.pageNumber <= 3) {
        return {
          ...page,
          groupIdentifier: 'CHAPTER_1',
          parsedName: lang === 'id' ? 'Bab 1: Dukungan Terkuat' : 'Chapter 1: Strongest Support',
        };
      } else if (page.pageNumber <= 6) {
        return {
          ...page,
          groupIdentifier: 'CHAPTER_2',
          parsedName: lang === 'id' ? 'Bab 2: Sentuhan Keajaiban Suci' : 'Chapter 2: Touch of Divine Miracle',
        };
      }
    }

    // Check for directory subfolder path delimiter "/" or "\"
    const slashIdx = page.name.indexOf('/');
    const backslashIdx = page.name.indexOf('\\');
    const pathDelimiterIdx = slashIdx !== -1 ? slashIdx : backslashIdx;

    if (pathDelimiterIdx !== -1) {
      const folderName = page.name.substring(0, pathDelimiterIdx);
      return {
        ...page,
        groupIdentifier: folderName,
        parsedName: folderName,
      };
    }

    // Check filenames using standard chapter regexes
    // e.g. "Ch.1_01.jpg", "bab_02_halaman1.png", "Chapter 3 - Page 4.jpg"
    const chapterRegex = /(?:CHAPTER|CH|CHAP|BAB|C)[_.\s-]*(\d+)/i;
    const match = page.name.match(chapterRegex);
    if (match && match[1]) {
      const capNum = parseInt(match[1]);
      return {
        ...page,
        groupIdentifier: `CHAPTER_${capNum}`,
        parsedName: lang === 'id' ? `Bab ${capNum}` : `Chapter ${capNum}`,
      };
    }

    // Fallback: Group into single main chapter
    return {
      ...page,
      groupIdentifier: 'CHAPTER_ALL',
      parsedName: lang === 'id' ? 'Bab Utama' : 'Main Chapter',
    };
  });

  // Calculate chapter boundaries
  let activeGroup = '';
  const pagesWithChapters: any[] = [];
  let chIdx = 0;

  pageGroups.forEach((pg) => {
    if (pg.groupIdentifier !== activeGroup) {
      chIdx++;
      activeGroup = pg.groupIdentifier;

      let title = pg.parsedName || pg.groupIdentifier;
      if (title.startsWith('CHAPTER_')) {
        const num = title.replace('CHAPTER_', '');
        title = lang === 'id' ? `Bab ${num}` : `Chapter ${num}`;
      }

      let customIndex = chIdx;
      if (chapterIndexes) {
        const storedIdx = chapterIndexes[`start_${pg.pageNumber}`] ?? chapterIndexes[String(chIdx)];
        if (storedIdx !== undefined) {
          customIndex = Number(storedIdx);
        }
      }

      chaptersList.push({
        index: customIndex,
        title: title,
        startPage: pg.pageNumber,
        endPage: pg.pageNumber,
      });
    } else {
      if (chaptersList[chIdx - 1]) {
        chaptersList[chIdx - 1].endPage = pg.pageNumber;
      }
    }

    if (includePagesWithChapters) {
      const currentCh = chaptersList[chIdx - 1];
      pagesWithChapters.push({
        ...pg,
        chapterIndex: currentCh?.index ?? chIdx,
        chapterTitle: currentCh?.title || (lang === 'id' ? 'Bab Utama' : 'Main Chapter'),
        isChapterStart: pg.pageNumber === (currentCh?.startPage ?? -1),
      });
    }
  });

  // Post-processing: If multiple chapters exist and the first is the fallback "Bab Utama" / "Main Chapter", rename it to "Bab 1" / "Chapter 1"
  if (chaptersList.length > 1) {
    const firstCh = chaptersList[0];
    if (firstCh && (firstCh.title === 'Bab Utama' || firstCh.title === 'Main Chapter')) {
      const newTitle = lang === 'id' ? 'Bab 1' : 'Chapter 1';
      firstCh.title = newTitle;
      if (includePagesWithChapters) {
        pagesWithChapters.forEach((p) => {
          if (p.chapterIndex === firstCh.index) {
            p.chapterTitle = newTitle;
          }
        });
      }
    }
  }

  // Apply custom chapter names if provided
  if (chapterNames) {
    chaptersList.forEach((ch) => {
      const customTitle = chapterNames[String(ch.index)] || chapterNames[`start_${ch.startPage}`];
      if (customTitle) {
        ch.title = customTitle;
        if (includePagesWithChapters) {
          pagesWithChapters.forEach((p) => {
            if (p.chapterIndex === ch.index) {
              p.chapterTitle = customTitle;
            }
          });
        }
      }
    });
  }

  // Sort chaptersList so that lower chapter numbers move up, and higher chapter numbers move down
  chaptersList.sort((a, b) => a.index - b.index);

  if (includePagesWithChapters) {
    // Re-sort pagesWithChapters to align with the newly sorted chapter order
    const chapterOrderMap = new Map<number, number>();
    chaptersList.forEach((ch, idx) => {
      chapterOrderMap.set(ch.index, idx);
    });

    pagesWithChapters.sort((a, b) => {
      const orderA = chapterOrderMap.get(a.chapterIndex) ?? 999999;
      const orderB = chapterOrderMap.get(b.chapterIndex) ?? 999999;
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      return a.pageNumber - b.pageNumber;
    });
  }

  return { pagesWithChapters, chaptersList };
}
