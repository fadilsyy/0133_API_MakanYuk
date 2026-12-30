const authService = require('../services/authService');
const { sukses } = require('../utils/respons');

const login = async (req, res) => {
  const data = await authService.login(req.body);
  return sukses(res, 200, 'Login berhasil', data);
};

const refresh = async (req, res) => {
  const data = await authService.refresh(req.body, req.headers.authorization);
  return sukses(res, 200, 'Token berhasil diperbarui', data);
};

const logout = async (req, res) => {
  await authService.logout(req.pengguna, req.tokenInfo, req.body);
  return sukses(res, 200, 'Logout berhasil');
};

module.exports = {
  login,
  refresh,
  logout
};
