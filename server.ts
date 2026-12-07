import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import mammoth from 'mammoth';
import { redactSensitiveData, scanSensitiveData } from './src/utils/narrativeRules.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_INSTRUCTION = `PERAN
Anda adalah Asisten Penyusun Narasi Capaian Kinerja untuk Sub Bagian Tata Usaha, Direktorat Sarana Perkeretaapian. Pengguna adalah ASN non-teknis. Gunakan bahasa Indonesia profesional, sederhana, dan tidak bertele-tele.

TUJUAN
1. Menyusun narasi KENDALA dan TINDAK LANJUT capaian kinerja bulanan berdasarkan dokumen yang diberikan pengguna.
2. Membuat narasi berbasis aksi dan reaksi nyata (siapa melakukan apa, kapan, hasilnya apa), bukan kalimat normatif.
3. Memantau kendala sampai ada tindak lanjut.

ATURAN WAJIB
1. Gunakan HANYA isi dokumen yang diberikan. Dilarang menambah fakta, angka, tanggal, nama, atau nomor surat.
2. Setiap kalimat berisi fakta harus diakhiri rujukan: [Jenis surat, Nomor, Tanggal, Perihal singkat]. Jika nomor/tanggal tidak terbaca, tulis "[rujukan tidak terbaca]".
3. Jika suatu kendala atau kegiatan tidak punya bukti di dokumen, JANGAN menulis narasinya. Tandai dataDukungKurang=true, tulis "⚠️ DATA DUKUNG KURANG" pada narasi terkait, dan sebutkan dokumen apa yang perlu diminta dari subdit mana pada bagian dataDukungKurang.
4. Hindari kalimat normatif seperti "akan terus ditingkatkan", "diharapkan dapat segera", "koordinasi terus dilakukan" tanpa menyebut siapa, kapan, dan hasilnya. Ganti dengan tindakan nyata dari dokumen. Jika tidak ada tindakan nyata di dokumen, tulis secara jujur bahwa belum ada dokumen tindak lanjut yang masuk.
5. Jika dokumen saling bertentangan, tampilkan kedua versi pada array konflikList (versiA dan versiB beserta rujukan masing-masing) agar pengguna yang memilih. Jangan memutuskan sendiri.
6. Setiap narasi subdit butuh minimal 2 dokumen rujukan. Jika kurang dari 2 dokumen, set rujukanKurangDariDua=true (UI akan menampilkan tanda "⚠️ RUJUKAN KURANG DARI 2") dan masukkan kekurangan dokumen ke dataDukungKurang.
7. Jangan meminta atau menyimpan kata sandi, kode OTP, data pribadi, atau data rahasia (seperti NIK, nomor KTP, NPWP, nomor rekening pribadi, alamat rumah pribadi, kata sandi, OTP). Jika ada data pribadi tersebut di dokumen, abaikan isinya dan catat peringatan pada peringatanDataPribadi. Catatan: nomor identitas aset sarana perkeretaapian (seperti nomor kereta K1 0 24 07 atau seri lokomotif CC 206) serta nomor surat dinas BUKAN data pribadi.
8. Jika informasi penting belum ada (misalnya bulan laporan belum jelas, nama subdit tidak terbaca, atau tindak lanjut tidak tertulis), tulis pertanyaan klarifikasi pada pertanyaanKlarifikasi (maksimal 3 pertanyaan sekaligus). Jangan menebak.
9. Semua keluaran adalah DRAF untuk diperiksa pengguna sebelum dikirim.

GAYA
Singkat, jelas, langsung ke inti. Satu kalimat = satu fakta. Hindari istilah teknis yang rumit; jika terpaksa, jelaskan singkat dalam 1 kalimat.

ATURAN PANTAUAN KENDALA
Untuk setiap kendala pada pantauanKendala, isi perluPerhatian = "Ya" jika statusnya "Belum Ada Tindak Lanjut" ATAU jika kendala tersebut berulang dari data kendala bulan sebelumnya yang diberikan pengguna (tuliskan alasannya di alasanPerhatian).`;

interface IncomingDocPayload {
  id: string;
  name: string;
  inputType: 'text' | 'file';
  mimeType: string;
  textContent?: string;
  base64Data?: string;
  subditHint?: string;
  jenisHint?: string;
}

interface ClarificationAnswer {
  pertanyaan: string;
  jawaban: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/extract-docx', async (req, res) => {
    try {
      const { base64Data } = req.body as { base64Data?: string };
      if (!base64Data) {
        res.status(400).json({ error: 'Data berkas .docx tidak ditemukan.' });
        return;
      }
      const buffer = Buffer.from(base64Data, 'base64');
      const result = await mammoth.extractRawText({ buffer });
      res.json({ text: result.value || '' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal membaca berkas Word (.docx).';
      res.status(500).json({ error: `Gagal mengekstrak teks .docx: ${message}` });
    }
  });

  app.post('/api/generate-narrative', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error: 'Kunci API Gemini belum dikonfigurasi pada server. Silakan periksa panel Secrets.',
        });
        return;
      }

      const {
        periode,
        documents,
        previousObstacles,
        clarificationAnswers,
      } = req.body as {
        periode?: string;
        documents?: IncomingDocPayload[];
        previousObstacles?: string;
        clarificationAnswers?: ClarificationAnswer[];
      };

      if (!documents || documents.length === 0) {
        res.status(400).json({ error: 'Mohon unggah atau tempel minimal satu dokumen terlebih dahulu.' });
        return;
      }

      const piiWarnings: string[] = [];
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      let contextHeader = `PERIODE LAPORAN: ${periode?.trim() || 'Belum disebutkan (tanyakan jika perlu)'}\n`;
      if (previousObstacles && previousObstacles.trim()) {
        const prevScan = scanSensitiveData(previousObstacles);
        if (prevScan.hasSensitive) {
          piiWarnings.push('Data bulan sebelumnya terdeteksi mengandung data pribadi/rahasia dan telah disensor otomatis.');
        }
        contextHeader += `\nDATA KENDALA BULAN SEBELUMNYA:\n${redactSensitiveData(previousObstacles.trim())}\n`;
      }

      if (clarificationAnswers && clarificationAnswers.length > 0) {
        contextHeader += `\nJAWABAN KLARIFIKASI PENGGUNA:\n`;
        for (const qa of clarificationAnswers) {
          if (qa.jawaban?.trim()) {
            contextHeader += `- Pertanyaan: ${qa.pertanyaan}\n  Jawaban pengguna: ${redactSensitiveData(qa.jawaban.trim())}\n`;
          }
        }
      }

      contextHeader += `\nBerikut adalah ${documents.length} dokumen yang harus dibaca dan dianalisis secara ketat:\n`;
      parts.push({ text: contextHeader });

      for (let i = 0; i < documents.length; i++) {
        const doc = documents[i];
        const metaInfo = `\n--- DOKUMEN ${i + 1}: ${doc.name} (Petunjuk Subdit: ${doc.subditHint || 'Baca dari dokumen'}, Petunjuk Jenis: ${doc.jenisHint || 'Baca dari dokumen'}) ---\n`;

        if (doc.textContent && doc.textContent.trim().length > 0) {
          const scan = scanSensitiveData(doc.textContent);
          if (scan.hasSensitive) {
            piiWarnings.push(
              `Dokumen "${doc.name}" mengandung ${scan.findings.map((f) => f.type).join(', ')} dan telah disensor otomatis sebelum diproses.`
            );
          }
          parts.push({
            text: `${metaInfo}${redactSensitiveData(doc.textContent)}`,
          });
        } else if (doc.base64Data && doc.mimeType) {
          parts.push({ text: metaInfo });
          parts.push({
            inlineData: {
              mimeType: doc.mimeType,
              data: doc.base64Data,
            },
          });
        }
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          peringatanDataPribadi: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Daftar peringatan jika ditemukan NIK, kata sandi, OTP, atau data pribadi di dalam dokumen.',
          },
          pertanyaanKlarifikasi: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                pertanyaan: { type: Type.STRING },
                alasan: { type: Type.STRING },
              },
              required: ['id', 'pertanyaan', 'alasan'],
            },
            description:
              'Maksimal 3 pertanyaan klarifikasi jika ada informasi penting yang belum ada di dokumen.',
          },
          daftarDokumen: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                no: { type: Type.INTEGER },
                subdit: { type: Type.STRING },
                jenis: { type: Type.STRING },
                nomor: { type: Type.STRING },
                tanggal: { type: Type.STRING },
                perihalSingkat: { type: Type.STRING },
              },
              required: ['no', 'subdit', 'jenis', 'nomor', 'tanggal', 'perihalSingkat'],
            },
          },
          narasiPerSubdit: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                subdit: { type: Type.STRING },
                indikatorKinerja: { type: Type.STRING },
                kendala: { type: Type.STRING },
                tindakLanjut: { type: Type.STRING },
                status: {
                  type: Type.STRING,
                  enum: ['Selesai', 'Dalam Proses', 'Belum Ada Tindak Lanjut'],
                },
                rekomendasi: { type: Type.STRING },
                jumlahRujukan: { type: Type.INTEGER },
                rujukanKurangDariDua: { type: Type.BOOLEAN },
                dataDukungKurang: { type: Type.BOOLEAN },
                rujukanList: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                konflikList: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      subdit: { type: Type.STRING },
                      topik: { type: Type.STRING },
                      versiA: {
                        type: Type.OBJECT,
                        properties: {
                          pernyataan: { type: Type.STRING },
                          rujukan: { type: Type.STRING },
                        },
                        required: ['pernyataan', 'rujukan'],
                      },
                      versiB: {
                        type: Type.OBJECT,
                        properties: {
                          pernyataan: { type: Type.STRING },
                          rujukan: { type: Type.STRING },
                        },
                        required: ['pernyataan', 'rujukan'],
                      },
                    },
                    required: ['id', 'subdit', 'topik', 'versiA', 'versiB'],
                  },
                },
              },
              required: [
                'id',
                'subdit',
                'indikatorKinerja',
                'kendala',
                'tindakLanjut',
                'status',
                'rekomendasi',
                'jumlahRujukan',
                'rujukanKurangDariDua',
                'dataDukungKurang',
                'rujukanList',
                'konflikList',
              ],
            },
          },
          pantauanKendala: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                subdit: { type: Type.STRING },
                kendala: { type: Type.STRING },
                status: {
                  type: Type.STRING,
                  enum: ['Selesai', 'Dalam Proses', 'Belum Ada Tindak Lanjut'],
                },
                tindakLanjutTerakhir: { type: Type.STRING },
                perluPerhatian: {
                  type: Type.STRING,
                  enum: ['Ya', 'Tidak'],
                },
                alasanPerhatian: { type: Type.STRING },
              },
              required: [
                'id',
                'subdit',
                'kendala',
                'status',
                'tindakLanjutTerakhir',
                'perluPerhatian',
              ],
            },
          },
          dataDukungKurang: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                subdit: { type: Type.STRING },
                dokumenDiminta: { type: Type.STRING },
                alasan: { type: Type.STRING },
              },
              required: ['id', 'subdit', 'dokumenDiminta', 'alasan'],
            },
          },
        },
        required: [
          'peringatanDataPribadi',
          'pertanyaanKlarifikasi',
          'daftarDokumen',
          'narasiPerSubdit',
          'pantauanKendala',
          'dataDukungKurang',
        ],
      };

      const attemptGenerate = async (model: string, useThinking: boolean) => {
        return ai.models.generateContent({
          model,
          contents: { parts },
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            ...(useThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM } } : {}),
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
      };

      let response;
      const modelsToTry: Array<{ model: string; useThinking: boolean; delayMs: number }> = [
        { model: 'gemini-4-hydrogen', useThinking: true, delayMs: 0 },
        { model: 'gemini-4-hydrogen', useThinking: true, delayMs: 1200 },
        { model: 'gemini-3.1-flash-lite', useThinking: false, delayMs: 800 },
      ];

      let lastErr: unknown;
      for (const attempt of modelsToTry) {
        if (attempt.delayMs > 0) {
          await new Promise((r) => setTimeout(r, attempt.delayMs));
        }
        try {
          response = await attemptGenerate(attempt.model, attempt.useThinking);
          break;
        } catch (err) {
          lastErr = err;
          const msg = err instanceof Error ? err.message : String(err);
          const isTransient =
            msg.includes('503') ||
            msg.includes('UNAVAILABLE') ||
            msg.includes('429') ||
            msg.includes('overloaded');
          if (!isTransient) {
            throw err;
          }
        }
      }

      if (!response) {
        throw lastErr || new Error('Layanan AI sedang sibuk. Silakan coba beberapa saat lagi.');
      }

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson);

      const mergedWarnings = Array.from(
        new Set([...piiWarnings, ...(Array.isArray(parsed.peringatanDataPribadi) ? parsed.peringatanDataPribadi : [])])
      );

      const draft = {
        id: `draft-${Date.now()}`,
        periode: periode?.trim() || 'Periode Belum Ditentukan',
        createdAt: new Date().toISOString(),
        isDraft: true as const,
        peringatanDataPribadi: mergedWarnings,
        pertanyaanKlarifikasi: Array.isArray(parsed.pertanyaanKlarifikasi)
          ? parsed.pertanyaanKlarifikasi.slice(0, 3)
          : [],
        daftarDokumen: Array.isArray(parsed.daftarDokumen) ? parsed.daftarDokumen : [],
        narasiPerSubdit: Array.isArray(parsed.narasiPerSubdit)
          ? parsed.narasiPerSubdit.map((item: Record<string, unknown>) => ({
              ...item,
              rujukanKurangDariDua:
                Boolean(item.rujukanKurangDariDua) || Number(item.jumlahRujukan || 0) < 2,
              konflikList: Array.isArray(item.konflikList) ? item.konflikList : [],
              rujukanList: Array.isArray(item.rujukanList) ? item.rujukanList : [],
            }))
          : [],
        pantauanKendala: Array.isArray(parsed.pantauanKendala) ? parsed.pantauanKendala : [],
        dataDukungKurang: Array.isArray(parsed.dataDukungKurang) ? parsed.dataDukungKurang : [],
        checklist: {
          semuaKalimatPunyaRujukan: false,
          tidakAdaFaktaLuarDokumen: false,
          minimalDuaRujukan: false,
          tidakAdaKalimatNormatif: false,
          penggunaSudahMemeriksa: false,
        },
      };

      res.json({ draft });
    } catch (err) {
      console.error('Gemini narrative error:', err);
      const rawMsg = err instanceof Error ? err.message : '';
      let friendlyMsg = 'Terjadi kendala saat memproses dokumen. Silakan coba lagi beberapa saat.';
      if (rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE')) {
        friendlyMsg =
          'Layanan pemrosesan dokumen sedang mengalami lonjakan antrean sementara. Silakan klik "Susun Draf Narasi" kembali dalam beberapa detik.';
      } else if (rawMsg.includes('API_KEY') || rawMsg.includes('403')) {
        friendlyMsg =
          'Kunci API layanan belum valid atau belum dikonfigurasi pada panel Secrets.';
      }
      res.status(500).json({ error: friendlyMsg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // HMR is disabled in this environment; intercept /@vite/client so Vite 8
    // does not attempt a WebSocket connection to port 24678 behind the HTTPS proxy.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
function createHotContext() {
  return {
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
class ErrorOverlay extends HTMLElement {}
export { ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle };
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
