import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

const aiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const GEMINI_MODEL = 'gemini-4-hydrogen';

function cleanStr(val: unknown, maxLen = 240): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function handleAiError(res: Response, error: unknown, contextLabel: string) {
  const message = error instanceof Error ? error.message : 'Terjadi kesalahan saat memanggil layanan AI.';
  console.error(`Error ${contextLabel}:`, message);

  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    res.status(429).json({
      error: 'Kuota permintaan AI sedang penuh (429). Silakan coba beberapa saat lagi atau periksa kuota API key Anda.',
    });
    return;
  }
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    res.status(403).json({
      error: 'Kunci GEMINI_API_KEY tidak valid atau tidak memiliki izin. Silakan periksa pengaturan Secrets.',
    });
    return;
  }
  res.status(500).json({ error: message });
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'edu-admin-api' });
});

// Legacy simple endpoint (preserved for compatibility)
app.post('/api/ai/perangkat-ajar', async (req: Request, res: Response) => {
  try {
    const subject = cleanStr(req.body?.subject, 100);
    const gradeLevel = cleanStr(req.body?.gradeLevel, 60);
    const topic = cleanStr(req.body?.topic, 220);
    const duration = cleanStr(req.body?.duration, 60) || '2 x 45 Menit';
    const modelType = cleanStr(req.body?.modelType, 80) || 'Problem Based Learning (PBL)';
    const academicYear = cleanStr(req.body?.academicYear, 20) || '2026/2027';
    const semester = cleanStr(req.body?.semester, 20) || 'Ganjil';

    if (!subject || !topic || !gradeLevel) {
      res.status(400).json({ error: 'Mata pelajaran, jenjang/kelas, dan topik pembelajaran wajib diisi.' });
      return;
    }

    if (!aiClient) {
      res.status(503).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi pada Secrets server. Silakan atur kunci API di panel Secrets.',
      });
      return;
    }

    const prompt = `Susun Perangkat Ajar / Modul Ajar Kurikulum Merdeka yang lengkap, terstruktur, dan siap digunakan guru di Indonesia.
Detail Pembelajaran:
- Mata Pelajaran: ${subject}
- Kelas / Fase: ${gradeLevel}
- Topik / Materi Pokok: ${topic}
- Alokasi Waktu: ${duration}
- Model Pembelajaran: ${modelType}
- Tahun Ajaran / Semester: ${academicYear} (${semester})

Gunakan bahasa Indonesia baku yang pedagogis, praktis, dan jelas.`;

    const response = await aiClient.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah pakar kurikulum nasional Indonesia yang menyusun Modul Ajar Kurikulum Merdeka terstruktur dan aplikatif untuk guru.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            identitasModul: { type: Type.STRING },
            tujuanPembelajaran: { type: Type.ARRAY, items: { type: Type.STRING } },
            pertanyaanPemantik: { type: Type.ARRAY, items: { type: Type.STRING } },
            kegiatanPembelajaran: {
              type: Type.OBJECT,
              properties: {
                pendahuluan: { type: Type.STRING },
                inti: { type: Type.STRING },
                penutup: { type: Type.STRING },
              },
            },
            asesmen: { type: Type.STRING },
            lkpdRingkas: { type: Type.STRING },
          },
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Respon AI kosong. Silakan coba lagi.' });
      return;
    }

    res.json({ modul: JSON.parse(rawText) });
  } catch (error: unknown) {
    handleAiError(res, error, 'generating perangkat ajar');
  }
});

// Full Perangkat Ajar (Cover, CP/TP/ATP, Prota, Promes, Modul Ajar/RPM, & 9-Stage Slides)
app.post('/api/ai/perangkat-ajar-lengkap', async (req: Request, res: Response) => {
  try {
    const educationLevel = cleanStr(req.body?.educationLevel, 30) || 'SMA';
    const gradeLevel = cleanStr(req.body?.gradeLevel, 60);
    const subject = cleanStr(req.body?.subject, 100);
    const topic = cleanStr(req.body?.topic, 220);
    const duration = cleanStr(req.body?.duration, 60) || '2 x 45 Menit';
    const modelType = cleanStr(req.body?.modelType, 80) || 'Problem Based Learning (PBL)';
    const academicYear = cleanStr(req.body?.academicYear, 20) || '2026/2027';
    const semester = cleanStr(req.body?.semester, 20) || 'Ganjil';
    const schoolName = cleanStr(req.body?.schoolName, 150) || 'Sekolah Indonesia';
    const teacherName = cleanStr(req.body?.teacherName, 120) || 'Guru Pengampu';

    if (!subject || !topic || !gradeLevel) {
      res.status(400).json({ error: 'Jenjang, kelas, mata pelajaran, dan topik/materi pokok wajib diisi.' });
      return;
    }

    if (!aiClient) {
      res.status(503).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi pada Secrets server. Silakan atur kunci API di panel Secrets.',
      });
      return;
    }

    const prompt = `Susun paket lengkap Perangkat Ajar Kurikulum Merdeka siap cetak dan siap mengajar dalam bahasa Indonesia baku.
Identitas Permintaan:
- Sekolah: ${schoolName}
- Guru Pengampu: ${teacherName}
- Jenjang: ${educationLevel}
- Kelas / Fase: ${gradeLevel}
- Mata Pelajaran: ${subject}
- Topik / Materi Pokok: ${topic}
- Alokasi Waktu: ${duration}
- Model Pembelajaran: ${modelType}
- Tahun Ajaran / Semester: ${academicYear} (${semester})

Ketentuan Wajib Output:
1. Pemetaan CP, 3-4 Tujuan Pembelajaran (TP), dan tabel Alur Tujuan Pembelajaran (ATP) 3-4 tahap.
2. Program Tahunan (Prota) 3-4 pokok bahasan lintas Semester Ganjil & Genap beserta alokasi JP.
3. Program Semester (Promes) untuk semester ${semester} berisi 4-5 baris distribusi bulan/minggu dan topik.
4. Modul Ajar / RPM lengkap (pemahaman bermakna, pertanyaan pemantik, kegiatan pendahuluan, inti sesuai sintaks ${modelType}, penutup, asesmen diagnostik/formatif/sumatif, bahan ajar ringkas, dan LKPD).
5. Media Presentasi / Slide Otomatis: HARUS tepat 9 slide berurutan sesuai 9 tahap alur pembelajaran:
   1. Pembuka
   2. Tujuan
   3. Pemantik
   4. Materi Inti
   5. Aktivitas Siswa
   6. Contoh
   7. Kesimpulan
   8. Refleksi
   9. Penutup
Setiap slide memiliki judul tahap, headline menarik, 3-4 poin ringkas padat, ide visual, dan catatan guru.`;

    const response = await aiClient.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah pakar kurikulum nasional Indonesia (Kurikulum Merdeka). Hasilkan JSON valid sesuai skema tanpa teks pembuka di luar JSON. Buat konten padat, realistis, dan langsung siap dipakai guru mengajar.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            identitas: {
              type: Type.OBJECT,
              properties: {
                fase: { type: Type.STRING },
                elemen: { type: Type.STRING },
                profilPelajarPancasila: { type: Type.ARRAY, items: { type: Type.STRING } },
                kompetensiAwal: { type: Type.STRING },
                saranaPrasarana: { type: Type.STRING },
              },
            },
            cpTpAtp: {
              type: Type.OBJECT,
              properties: {
                capaianPembelajaran: { type: Type.STRING },
                tujuanPembelajaran: { type: Type.ARRAY, items: { type: Type.STRING } },
                alurTujuanPembelajaran: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      tahap: { type: Type.STRING },
                      tp: { type: Type.STRING },
                      materiPokok: { type: Type.STRING },
                      alokasiJp: { type: Type.STRING },
                      dimensiProfil: { type: Type.STRING },
                    },
                  },
                },
              },
            },
            prota: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  semester: { type: Type.STRING },
                  topikUtama: { type: Type.STRING },
                  alokasiJp: { type: Type.STRING },
                  keterangan: { type: Type.STRING },
                },
              },
            },
            promes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  bulan: { type: Type.STRING },
                  mingguKe: { type: Type.STRING },
                  topikSubtopik: { type: Type.STRING },
                  alokasiJp: { type: Type.STRING },
                  metode: { type: Type.STRING },
                },
              },
            },
            modulAjar: {
              type: Type.OBJECT,
              properties: {
                pemahamanBermakna: { type: Type.STRING },
                pertanyaanPemantik: { type: Type.ARRAY, items: { type: Type.STRING } },
                pendahuluan: { type: Type.STRING },
                inti: { type: Type.STRING },
                penutup: { type: Type.STRING },
                asesmenDiagnostik: { type: Type.STRING },
                asesmenFormatif: { type: Type.STRING },
                asesmenSumatif: { type: Type.STRING },
                bahanAjarRingkas: { type: Type.STRING },
                lkpdTugas: { type: Type.STRING },
              },
            },
            slides: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stageNumber: { type: Type.INTEGER },
                  stageTitle: { type: Type.STRING },
                  headline: { type: Type.STRING },
                  bulletPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                  visualIdea: { type: Type.STRING },
                  teacherNotes: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Respon AI kosong. Silakan coba lagi.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ perangkatAjar: parsed });
  } catch (error: unknown) {
    handleAiError(res, error, 'generating perangkat ajar lengkap');
  }
});

// Official School Letter Generator (AI)
app.post('/api/ai/surat-resmi', async (req: Request, res: Response) => {
  try {
    const letterType = cleanStr(req.body?.letterType, 80);
    const recipient = cleanStr(req.body?.recipient, 160);
    const purpose = cleanStr(req.body?.purpose, 300);
    const eventDate = cleanStr(req.body?.eventDate, 60);
    const eventTime = cleanStr(req.body?.eventTime, 60);
    const eventLocation = cleanStr(req.body?.eventLocation, 140);
    const additionalNotes = cleanStr(req.body?.additionalNotes, 400);
    const schoolName = cleanStr(req.body?.schoolName, 150) || 'SMA Negeri 1 Nusantara';
    const academicYear = cleanStr(req.body?.academicYear, 20) || '2026/2027';

    const allowedLetterTypes = ['Surat Undangan Wali Murid', 'Surat Keterangan Siswa', 'Surat Tugas Guru'];
    if (!allowedLetterTypes.includes(letterType) || !purpose) {
      res.status(400).json({ error: 'Jenis surat resmi dan perihal/keperluan wajib diisi.' });
      return;
    }

    if (!aiClient) {
      res.status(503).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi pada Secrets server. Silakan atur kunci API di panel Secrets.',
      });
      return;
    }

    const prompt = `Buat draf surat dinas resmi sekolah di Indonesia dengan tata bahasa baku EYD sesuai jenis surat berikut:
- Jenis Surat: ${letterType}
- Nama Sekolah: ${schoolName}
- Tahun Ajaran: ${academicYear}
- Penerima / Subjek Surat: ${recipient || 'Pihak Terkait'}
- Keperluan / Perihal: ${purpose}
- Tanggal Pelaksanaan/Berlaku: ${eventDate || 'Menyesuaikan'}
- Waktu: ${eventTime || '-'}
- Tempat: ${eventLocation || schoolName}
- Catatan Tambahan: ${additionalNotes || '-'}

Susun bagian nomor surat saran, lampiran, hal, tujuan surat, paragraf pembuka, detail terstruktur (label-nilai), paragraf isi utama, paragraf penutup, dan jabatan penandatangan.`;

    const response = await aiClient.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah Kepala Tata Usaha sekolah menengah Indonesia yang ahli menulis surat dinas resmi yang sopan, rapi, dan sesuai pedoman tata naskah dinas Kemendikdasmen.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            nomorSuratSaran: { type: Type.STRING },
            lampiran: { type: Type.STRING },
            hal: { type: Type.STRING },
            tujuanSurat: { type: Type.STRING },
            paragrafPembuka: { type: Type.STRING },
            detailAgenda: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  value: { type: Type.STRING },
                },
              },
            },
            paragrafIsi: { type: Type.STRING },
            paragrafPenutup: { type: Type.STRING },
            jabatanPenandatangan: { type: Type.STRING },
          },
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Respon AI kosong. Silakan coba lagi.' });
      return;
    }

    res.json({ surat: JSON.parse(rawText) });
  } catch (error: unknown) {
    handleAiError(res, error, 'generating surat resmi');
  }
});

// AI Assessment / Bank Soal Generator
app.post('/api/ai/bank-soal', async (req: Request, res: Response) => {
  try {
    const educationLevel = cleanStr(req.body?.educationLevel, 30) || 'SMA';
    const gradeLevel = cleanStr(req.body?.gradeLevel, 60) || 'Kelas XI';
    const subject = cleanStr(req.body?.subject, 100);
    const topic = cleanStr(req.body?.topic, 220);
    const difficulty = cleanStr(req.body?.difficulty, 40) || 'HOTS';
    const questionType = cleanStr(req.body?.questionType, 50) || 'Pilihan Ganda';
    const rawCount = Number(req.body?.questionCount);
    const questionCount = Number.isFinite(rawCount) ? Math.max(1, Math.min(15, Math.round(rawCount))) : 5;
    const academicYear = cleanStr(req.body?.academicYear, 20) || '2026/2027';
    const semester = cleanStr(req.body?.semester, 20) || 'Ganjil';

    if (!subject || !topic) {
      res.status(400).json({ error: 'Mata pelajaran dan topik soal wajib diisi.' });
      return;
    }

    if (!aiClient) {
      res.status(503).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi pada Secrets server. Silakan atur kunci API di panel Secrets.',
      });
      return;
    }

    const pgCount =
      questionType === 'Esai'
        ? 0
        : questionType === 'Campuran (PG & Esai)'
        ? Math.max(1, Math.ceil(questionCount * 0.7))
        : questionCount;
    const essayCount =
      questionType === 'Pilihan Ganda' ? 0 : Math.max(1, questionCount - pgCount);

    const prompt = `Susun Bank Soal Asesmen Kurikulum Merdeka beserta Kisi-Kisi dan Kunci Jawaban Lengkap.
Spesifikasi:
- Jenjang & Kelas: ${educationLevel} - ${gradeLevel}
- Mata Pelajaran: ${subject}
- Topik / Materi Pokok: ${topic}
- Tingkat Kesulitan Utama: ${difficulty} (LOTS = C1-C2, MOTS = C3, HOTS = C4-C6 penalaran/studi kasus)
- Jumlah Soal Pilihan Ganda (4 opsi A-D, tepat 1 jawaban benar): ${pgCount} butir
- Jumlah Soal Esai / Uraian: ${essayCount} butir
- Tahun Ajaran / Semester: ${academicYear} (${semester})

Pastikan:
1. Setiap soal PG memiliki tepat 4 opsi jawaban ('options' panjang 4, TANPA awalan huruf A./B./C./D.) dan 'correctIndex' 0..3 serta 'explanation' pembahasan singkat.
2. Kisi-kisi memuat tepat ${pgCount + essayCount} baris sesuai butir soal.
3. Soal HOTS wajib berbentuk stimulus konteks/analisis, bukan hafalan sederhana.`;

    const response = await aiClient.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah spesialis evaluasi pendidikan Indonesia. Keluarkan JSON valid sesuai skema untuk kisi-kisi, soal PG, soal esai, kunci jawaban, dan pedoman penskoran.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            ringkasanAsesmen: { type: Type.STRING },
            kisiKisi: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  no: { type: Type.INTEGER },
                  indikator: { type: Type.STRING },
                  levelKognitif: { type: Type.STRING },
                  bentukSoal: { type: Type.STRING },
                  tingkatKesulitan: { type: Type.STRING },
                },
              },
            },
            soalPg: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  no: { type: Type.INTEGER },
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                  cognitiveLevel: { type: Type.STRING },
                },
              },
            },
            soalEsai: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  no: { type: Type.INTEGER },
                  question: { type: Type.STRING },
                  rubricAnswer: { type: Type.STRING },
                  maxScore: { type: Type.INTEGER },
                  cognitiveLevel: { type: Type.STRING },
                },
              },
            },
            pedomanPenskoran: { type: Type.STRING },
          },
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Respon AI kosong. Silakan coba lagi.' });
      return;
    }

    res.json({ bankSoal: JSON.parse(rawText) });
  } catch (error: unknown) {
    handleAiError(res, error, 'generating bank soal');
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Edu Admin server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
