/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ManhwaPage } from '../../../types';

export async function generateSampleComicPages(
  onProgress?: (progress: number, page: number) => void
): Promise<ManhwaPage[]> {
  const pages: ManhwaPage[] = [];
  const totalPagesCount = 6;

  for (let i = 1; i <= totalPagesCount; i++) {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D context');

    if (i === 1) {
      // --- PAGE 1: COVER ---
      const grad = ctx.createLinearGradient(0, 0, 0, 1200);
      grad.addColorStop(0, '#020617');
      grad.addColorStop(0.5, '#0f172a');
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 800, 1200);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      for (let s = 0; s < 100; s++) {
        const rx = Math.random() * 800;
        const ry = Math.random() * 1200;
        const size = Math.random() * 2 + 1;
        ctx.fillRect(rx, ry, size, size);
      }

      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillStyle = '#ea580c';
      ctx.textAlign = 'center';
      ctx.fillText('MANGAREADER EXCLUSIVE', 400, 120);

      ctx.font = '900 42px Inter, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(234, 88, 12, 0.8)';
      ctx.shadowBlur = 20;
      ctx.fillText('THE SYSTEM RENEGADE', 400, 180);
      ctx.shadowBlur = 0;

      ctx.font = 'bold 24px Inter, sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('BAB 1: KEBANGKITAN BAYANGAN', 400, 230);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 2;
      ctx.strokeRect(40, 280, 720, 840);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(60, 300, 680, 420);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(60, 740, 680, 360);

      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('Di dunia yang dikuasai oleh System dan Monster Gate...', 400, 500);
      ctx.fillText('Seorang Hunter Rank-E yang sekarat menemukan rahasia kuno.', 400, 540);

      ctx.font = 'bold italic 22px Inter, sans-serif';
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('"System tersembunyi telah diaktifkan!"', 400, 890);

    } else if (i === 2) {
      // --- PAGE 2: CHAPTER 1 PAGE 1 ---
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, 800, 1200);

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;

      ctx.strokeRect(50, 50, 700, 320);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(50, 50, 700, 320);

      ctx.strokeRect(50, 390, 330, 400);
      ctx.fillStyle = '#111827';
      ctx.fillRect(50, 390, 330, 400);

      ctx.strokeRect(420, 390, 330, 400);
      ctx.fillStyle = '#111827';
      ctx.fillRect(420, 390, 330, 400);

      ctx.strokeRect(50, 810, 700, 340);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(50, 810, 700, 340);

      ctx.font = 'bold 24px Inter, sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.textAlign = 'center';
      ctx.fillText('Kuil Ganda — Dungeon Bawah Tanah', 400, 200);

      ctx.font = '16px Inter, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Jin-Woo terengah-engah di atas lantai batu yang dingin...', 215, 590);
      ctx.fillText('Patung raksasa mulai menggerakkan matanya yang merah!', 585, 590);

      ctx.fillStyle = '#dc2626';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(585, 500, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillStyle = '#f87171';
      ctx.fillText('Raksasa Stone Statue: "BERLUTUTLAH!"', 400, 980);

    } else if (i === 3) {
      // --- PAGE 3: CHAPTER 1 PAGE 2 ---
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, 800, 1200);

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1;
      for (let l = 0; l < 20; l++) {
        const rx = Math.random() * 800;
        const ry = Math.random() * 1200;
        const rh = Math.random() * 200 + 50;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + (Math.random() * 20 - 10), ry - rh);
        ctx.stroke();
      }

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(350, 950);
      ctx.lineTo(450, 950);
      ctx.lineTo(420, 650);
      ctx.lineTo(380, 650);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#06b6d4';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 25;
      ctx.beginPath();
      ctx.arc(430, 750, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = '#0891b2';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(100, 1020, 600, 90, 12);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.fillText('Kekuatan Raja Bayangan telah terbangun sepenuhnya.', 400, 1060);
      ctx.fillText('Pasukan kegelapan kini siap mematuhi setiap perintah.', 400, 1090);

    } else if (i === 4) {
      // --- PAGE 4: CHAPTER 2 PAGE 1 ---
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, 800, 1200);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.04)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 800; g += 40) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, 1200);
        ctx.stroke();
      }
      for (let g = 0; g < 1200; g += 40) {
        ctx.beginPath();
        ctx.moveTo(0, g);
        ctx.lineTo(800, g);
        ctx.stroke();
      }

      ctx.font = 'bold 32px Inter, sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.textAlign = 'center';
      ctx.fillText('BAB 2: KEKUATAN TERSEMBUNYI', 400, 200);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(2, 132, 199, 0.5)';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.roundRect(100, 320, 600, 520, 20);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#0369a1';
      ctx.fillRect(100, 320, 600, 60);

      ctx.font = 'bold 22px Inter, monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('[ NOTIFIKASI SYSTEM ]', 400, 360);

      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('Selamat! Anda telah menyelesaikan Quest Tersembunyi:', 400, 440);

      ctx.font = 'bold 24px Inter, sans-serif';
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('"Keberanian Sang Lemah"', 400, 490);

      ctx.font = '16px Inter, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Hadiah pembersihan quest kini telah tersedia untuk diklaim.', 400, 560);
      ctx.fillText('Apakah Anda ingin menerimanya sekarang?', 400, 595);

      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(280, 660, 240, 60, 30);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('TERIMA HADIAH', 400, 698);

      ctx.strokeStyle = '#1e293b';
      ctx.strokeRect(100, 920, 600, 200);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(100, 920, 600, 200);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillText('Jin-Woo: "System...? Ini bukan sekadar ilusi!"', 400, 1025);

    } else if (i === 5) {
      // --- PAGE 5: CHAPTER 2 PAGE 2 ---
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, 800, 1200);

      ctx.strokeStyle = 'rgba(6, 182, 212, 0.03)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 800; g += 50) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, 1200);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(8, 47, 73, 0.85)';
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(6, 182, 212, 0.3)';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.roundRect(80, 80, 640, 960, 16);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.font = 'bold 26px Inter, monospace';
      ctx.fillStyle = '#22d3ee';
      ctx.textAlign = 'left';
      ctx.fillText('INFORMASI STATUS PEMAIN', 120, 150);

      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(120, 180);
      ctx.lineTo(680, 180);
      ctx.stroke();

      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('NAMA: SUNG JIN-WOO', 120, 240);
      ctx.fillText('GELAR: RAJA BAYANGAN', 120, 290);
      ctx.fillText('LEVEL: 99', 120, 340);

      ctx.fillText('HP  [45,320 / 45,320]', 120, 410);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(120, 430, 560, 25);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(120, 430, 560, 25);

      ctx.fillStyle = '#ffffff';
      ctx.fillText('MP  [12,800 / 12,800]', 120, 490);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(120, 510, 560, 25);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(120, 510, 560, 25);

      ctx.strokeStyle = 'rgba(6, 182, 212, 0.5)';
      ctx.beginPath();
      ctx.moveTo(120, 580);
      ctx.lineTo(680, 580);
      ctx.stroke();

      ctx.fillStyle = '#22d3ee';
      ctx.fillText('STATISTIK DASAR:', 120, 630);

      ctx.fillStyle = '#ffffff';
      ctx.font = '19px Inter, monospace';
      ctx.fillText('- KEKUATAN (STR)     : 242 (+50)', 140, 690);
      ctx.fillText('- KELINCAHAN (AGI)    : 250', 140, 740);
      ctx.fillText('- INDERA (SEN)       : 180', 140, 790);
      ctx.fillText('- KECERDASAN (INT)   : 155', 140, 840);
      ctx.fillText('- VITALITAS (VIT)    : 220', 140, 890);

      ctx.fillStyle = '#eab308';
      ctx.fillText('POIN STATUS TERSISA  : 0', 120, 970);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(80, 1070, 640, 100, 12);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold italic 18px Inter, sans-serif';
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.fillText('Jin-Woo: "System ini memberiku pertumbuhan yang tak terbatas..."', 400, 1110);
      ctx.fillText('"Aku akan terus melaju hingga mencapai puncak tertinggi!"', 400, 1145);

    } else if (i === 6) {
      // --- PAGE 6: CHAPTER 2 PAGE 3 ---
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, 800, 1200);

      const radial = ctx.createRadialGradient(400, 450, 50, 400, 450, 400);
      radial.addColorStop(0, '#1e1b4b');
      radial.addColorStop(1, '#020617');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, 800, 1200);

      ctx.font = '900 64px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#eab308';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 10;
      ctx.fillText('BERSAMBUNG...', 400, 420);
      ctx.shadowBlur = 0;

      ctx.font = '500 22px Inter, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('( To Be Continued )', 400, 490);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(100, 650, 600, 280, 20);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('TERIMA KASIH TELAH MEMBACA!', 400, 710);

      ctx.font = '500 15px Inter, sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('Ini adalah komik sampel yang dibuat secara dinamis dan offline', 400, 765);
      ctx.fillText('untuk menguji performa pembaca buku komik multi-bab modern ini.', 400, 795);
      ctx.fillText('Gunakan fitur zoom cubit, auto-scroll, penanda buku kustom,', 400, 835);
      ctx.fillText('atau ubah opsi tampilan warna font dan tema sesuka Anda!', 400, 865);

      ctx.font = 'bold 16px Inter, monospace';
      ctx.fillStyle = '#ea580c';
      ctx.fillText('MANGAREADER OFFLINE ENGINE', 400, 1050);
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => {
        if (b) resolve(b);
        else reject(new Error('Canvas conversion failed'));
      }, 'image/jpeg', 0.85);
    });

    pages.push({
      pageNumber: i,
      name: `page_${String(i).padStart(3, '0')}.jpg`,
      blob,
      mimeType: 'image/jpeg',
    });

    if (onProgress) {
      onProgress(Math.round((i / totalPagesCount) * 100), i);
    }
    await new Promise((resolve) => setTimeout(resolve, 30));
  }

  return pages;
}
