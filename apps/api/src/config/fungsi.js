// Helper yang masih dipakai controller. Sisa kode proyek lain sudah dibuang.
const config = require("./database");
const mysql = require("mysql");
const pool = mysql.createPool(config);

const cekArray = async (parameterbody, selainbody) => {
  for (const key in parameterbody) {
    if (Object.hasOwnProperty.call(parameterbody, key)) {
      const value = parameterbody[key];
      if (Array.isArray(value) && !selainbody.includes(key)) {
        return true;
      }
    }
  }
  return false;
}

const decrypt = async (text, validasi) => {
  if (text == undefined) {
    text = "";
  }
  var query = "SELECT FC_decrypt(?, ?) AS hasil"
  var decrypt = await new Promise((resolve) => {
    pool.query(query, [text, validasi], async (err, res) => {
      if (err) {
        throw err
      }
      else {
        var response = Object.values(JSON.parse(JSON.stringify(res)));
        resolve(response[0].hasil);
      }
    })
  });
  if (decrypt == null && text != '') {
    var decrypt = null;
  }
  else if (decrypt == null) {
    var decrypt = "";
  }

  // if (decrypt == null) {
  //   var decrypt = "";
  // }
  return decrypt
  
}

const encrypt = async (text, validasi) => {
  var query = "SELECT FC_encrypt(?, ?) AS hasil"
  const encrypt = await new Promise((resolve) => {
    pool.query(query, [text, validasi], async (err, res) => {
      if (err) {
        throw err
      }
      else {
        var response = Object.values(JSON.parse(JSON.stringify(res)));
        resolve(response[0].hasil);
      }
    })
  });
  return encrypt
  
}

module.exports = { cekArray, decrypt, encrypt };
