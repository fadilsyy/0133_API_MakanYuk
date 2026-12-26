const KONFIGURASI_ANGGOTA = {
  asisten: {
    peranDb: 'Asisten Dosen',
    label: 'Asisten'
  },
  instruktur: {
    peranDb: 'Instruktur',
    label: 'Instruktur'
  }
};

const petakanPeranPublik = (peranDb) => {
  return peranDb === 'Asisten Dosen' ? 'Asisten' : peranDb;
};

module.exports = {
  KONFIGURASI_ANGGOTA,
  petakanPeranPublik
};
