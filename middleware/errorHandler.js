const { gagal } = require('../utils/respons');

const ruteTidakDitemukan = (req, res) => {
  return gagal(res, 404, 'Rute tidak ditemukan');
};

const penanganError = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return gagal(res, 400, 'Format JSON tidak valid');
  }

  console.error(err);
  return gagal(res, 500, 'Terjadi kesalahan pada server');
};

module.exports = {
  ruteTidakDitemukan,
  penanganError
};
