// Catat error lengkap di log server, tapi jangan kirim detailnya ke browser.
function hideErr(err) {
  console.error(err);
  return process.env.NODE_ENV === 'development' ? String(err && err.message ? err.message : err) : undefined;
}
module.exports = { hideErr };
