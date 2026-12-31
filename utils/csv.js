const TEMPLATE_CSV_NAMA = 'template_anggota_makanyuk.csv';

const TEMPLATE_CSV_KONTEN = [
  'username,password,nama,telegram,role',
  'asisten_baru,Password123,Budi Santoso,628123456789,Asisten',
  'instruktur1,Password123,Siti Aminah,sitiaminah_tele,Instruktur'
].join('\r\n');

const TEMPLATE_CSV_JADWAL_NAMA = 'template_jadwal_makanyuk.csv';

const TEMPLATE_CSV_JADWAL_KONTEN = [
  'username,kode_mk,hari',
  'asisten_baru,IF101,Senin;Rabu',
  'instruktur1,IF102,Selasa'
].join('\r\n');

const parseCsv = (teks) => {
  const sumber = String(teks).replace(/^\uFEFF/, '');
  const semuaBaris = [];
  let kolom = [];
  let nilai = '';
  let dalamKutip = false;
  let barisFisik = 1;
  let nomorBarisAwal = 1;

  const tutupBaris = () => {
    kolom.push(nilai);
    nilai = '';
    if (kolom.some((sel) => sel.trim() !== '')) {
      semuaBaris.push({ nomorBaris: nomorBarisAwal, kolom });
    }
    kolom = [];
  };

  for (let i = 0; i < sumber.length; i += 1) {
    const ch = sumber[i];

    if (dalamKutip) {
      if (ch === '"') {
        if (sumber[i + 1] === '"') {
          nilai += '"';
          i += 1;
        } else {
          dalamKutip = false;
        }
      } else {
        if (ch === '\n') {
          barisFisik += 1;
        }
        nilai += ch;
      }
      continue;
    }

    if (ch === '"') {
      if (nilai !== '') {
        return { error: 'Format tanda kutip pada berkas CSV tidak valid' };
      }
      dalamKutip = true;
    } else if (ch === ',') {
      kolom.push(nilai);
      nilai = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && sumber[i + 1] === '\n') {
        i += 1;
      }
      tutupBaris();
      barisFisik += 1;
      nomorBarisAwal = barisFisik;
    } else {
      nilai += ch;
    }
  }

  if (dalamKutip) {
    return { error: 'Format tanda kutip pada berkas CSV tidak valid' };
  }

  if (nilai !== '' || kolom.length > 0) {
    tutupBaris();
  }

  if (semuaBaris.length === 0) {
    return { header: [], baris: [] };
  }

  const header = semuaBaris[0].kolom.map((sel) => sel.trim().toLowerCase());
  return { header, baris: semuaBaris.slice(1) };
};

module.exports = {
  TEMPLATE_CSV_NAMA,
  TEMPLATE_CSV_KONTEN,
  TEMPLATE_CSV_JADWAL_NAMA,
  TEMPLATE_CSV_JADWAL_KONTEN,
  parseCsv
};
