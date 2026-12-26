const seedSuperAdmin = require('./superAdminSeed');
const seedPeriodeAkademik = require('./periodeAkademikSeed');
const seedMatakuliah = require('./matakuliahSeed');
const seedAdmin = require('./adminSeed');
const seedAsisten = require('./asistenSeed');
const seedPenugasanHari = require('./penugasanHariSeed');
const seedPerangkat = require('./perangkatSeed');
const seedPengambilanHarian = require('./pengambilanHarianSeed');
const seedLogBroadcast = require('./logBroadcastSeed');

const REGISTRY_SEED = {
  superadmin: seedSuperAdmin,
  periode_akademik: seedPeriodeAkademik,
  matakuliah: seedMatakuliah,
  admin: seedAdmin,
  asisten: seedAsisten,
  penugasan_hari: seedPenugasanHari,
  perangkat: seedPerangkat,
  pengambilan_harian: seedPengambilanHarian,
  log_broadcast: seedLogBroadcast
};

const URUTAN_SEED = [
  'superadmin',
  'periode_akademik',
  'matakuliah',
  'admin',
  'asisten',
  'penugasan_hari',
  'perangkat',
  'pengambilan_harian',
  'log_broadcast'
];

const ALIAS_SEED = {
  periode: 'periode_akademik',
  penugasan: 'penugasan_hari',
  pengambilan: 'pengambilan_harian',
  log: 'log_broadcast'
};

const normalisasiTarget = (argumen) => {
  if (!argumen || argumen.length === 0 || (argumen.length === 1 && argumen[0] === 'all')) {
    return URUTAN_SEED;
  }

  return argumen.map((item) => {
    const kunci = String(item).trim().toLowerCase();
    const namaResmi = ALIAS_SEED[kunci] || kunci;
    if (!REGISTRY_SEED[namaResmi]) {
      throw new Error(
        `Seeder '${item}' tidak dikenali. Pilihan tersedia: all, ${URUTAN_SEED.join(', ')}`
      );
    }

    return namaResmi;
  });
};

const jalankanSeed = async (argumen) => {
  const daftarTarget = normalisasiTarget(argumen);

  for (const nama of daftarTarget) {
    const pesan = await REGISTRY_SEED[nama]();
    console.log(`[seed:${nama}] ${pesan}`);
  }
};

module.exports = {
  URUTAN_SEED,
  jalankanSeed
};
