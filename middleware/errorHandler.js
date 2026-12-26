const AppError = require('../utils/appError');
const { gagal } = require('../utils/respons');

const ruteTidakDitemukan = (req, res) => {
  return gagal(res, 404, 'Rute tidak ditemukan');
};

const penanganError = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return gagal(res, err.statusCode, err.message, err.kesalahan);
  }

  if (err && err.type === 'entity.too.large') {
    return gagal(res, 413, 'Ukuran data permintaan terlalu besar');
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return gagal(res, 400, 'Format JSON tidak valid');
  }

  if (err && (err.code === 'ER_CHECK_CONSTRAINT_VIOLATED' || err.errno === 3819)) {
    return gagal(res, 400, 'Data tidak memenuhi aturan format');
  }

  if (err && (err.code === 'ER_DUP_ENTRY' || err.errno === 1062)) {
    return gagal(res, 409, 'Data sudah digunakan');
  }

  if (err && (err.code === 'ER_SIGNAL_EXCEPTION' || err.errno === 1644)) {
    return gagal(res, 422, 'Permintaan melanggar aturan bisnis');
  }

  console.error(err);
  return gagal(res, 500, 'Terjadi kesalahan pada server');
};

module.exports = {
  ruteTidakDitemukan,
  penanganError
};
