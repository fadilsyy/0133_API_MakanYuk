const fs = require('fs');
const path = require('path');

const { waktuSekarangWIB } = require('./waktu');

const FILE_PERIODE_AKTIF = path.join(__dirname, '..', 'data', 'periode-aktif.json');
const DIR_DATA = path.dirname(FILE_PERIODE_AKTIF);
const POLA_PERIODE_ID = /^PR-\d{3}$/;

const bacaPeriodeAktifId = () => {
  try {
    const isi = fs.readFileSync(FILE_PERIODE_AKTIF, 'utf8');
    const data = JSON.parse(isi);
    const id = typeof data?.periode_aktif_id === 'string'
      ? data.periode_aktif_id.trim()
      : '';
    return POLA_PERIODE_ID.test(id) ? id : null;
  } catch {
    return null;
  }
};

const simpanPeriodeAktifId = (periodeId) => {
  const id = typeof periodeId === 'string' ? periodeId.trim() : '';
  if (!POLA_PERIODE_ID.test(id)) {
    throw new Error('Format periode_aktif_id tidak valid');
  }

  fs.mkdirSync(DIR_DATA, { recursive: true });
  const fileTmp = `${FILE_PERIODE_AKTIF}.tmp`;
  const muatan = JSON.stringify(
    {
      periode_aktif_id: id,
      diperbarui_pada: waktuSekarangWIB()
    },
    null,
    2
  );
  fs.writeFileSync(fileTmp, `${muatan}\n`, 'utf8');
  fs.renameSync(fileTmp, FILE_PERIODE_AKTIF);
  return id;
};

module.exports = {
  FILE_PERIODE_AKTIF,
  bacaPeriodeAktifId,
  simpanPeriodeAktifId
};
