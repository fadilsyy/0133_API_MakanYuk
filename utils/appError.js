class AppError extends Error {
  constructor(statusCode, pesan, kesalahan = undefined) {
    super(pesan);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.kesalahan = kesalahan;
    this.isOperational = true;
  }
}

module.exports = AppError;
