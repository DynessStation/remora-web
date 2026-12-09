const { hideErr } = require("../../lib/errors");
const config = require('../../config/database');
const mysql = require('mysql');
const pool = mysql.createPool(config);
var jwt = require('jsonwebtoken');
const authjwt = require('../../config/authjwt');
const configFungsi = require('../../config/fungsi');

pool.on('error',(err)=> {
  console.error(err);
});
module.exports = {

  async login(req, resapp) {
    if (await configFungsi.cekArray(req.body, ['']) == true) {
      return resapp.status(403).json({ 
        pesan: 'Format input tidak diizinkan'
      });
    }
    var username = req.body.username;
    var password = req.body.password;
    var usernamevalidate = process.env.LOGIN_ID_KEY + username;
    var passwordvalidate = process.env.LOGIN_PASSWORD_KEY + password;
    
    var queryLogin = `SELECT FC_encrypt(id, '${usernamevalidate}') AS idaccount, name, position, level, created_at FROM account WHERE username = ? AND password = FC_encrypt(?,'${passwordvalidate}') AND level = 1 AND status = 1`;

    var paramLogin = [username, password];
    
    const dataLogin = await new Promise((resolve) => {
      pool.query(queryLogin, paramLogin,
      async (err, res) => {
        if (err) {
          return resapp.status(500).json({ 
            pesan: 'Ada kesalahan', error: hideErr(err) 
          });
        }
        else {
          var response = Object.values(JSON.parse(JSON.stringify(res)));
          resolve(response);
        }
       
      });
    });
    
    if (dataLogin.length == 0) {
      var status = 1;
      var pesan = "Username / password salah";
      return resapp.status(200).json({
        status: status,
        pesan: pesan
      });
    }
    else {
      var status = 99;
      var pesan = "Login Sukses";
      return resapp.status(200).json({ 
        status: status,
        pesan: pesan,
        token: jwt.sign(
          { sub: dataLogin[0].idaccount, level: dataLogin[0].level },
          authjwt.secret,
          { expiresIn: require('../../config/env').jwtExpiresIn }
        ),
        idaccount: dataLogin[0].idaccount,
        name: dataLogin[0].name,
        position: dataLogin[0].position,
        level: dataLogin[0].level,
        created_at: dataLogin[0].created_at
      });
    }
  },

  async logout(req, resapp){
    var idakun = req.body.idakun;
    var idakun = await configFungsi.decrypt(idakun, 'GIBLOGIN');
    await new Promise((resolve) => {
      pool.getConnection(async function(err, connection) {
        await connection.beginTransaction(async function (err) {
          if (err) {
            connection.rollback(function() {
              connection.release();
            });
            return resapp.status(500).json({ 
              pesan: 'Ada kesalahan', error: hideErr(err) 
            });
          } 
          else {
            var queryPerbarui = "UPDATE akun SET waktu_logout = NOW() WHERE idakun = ? AND status_akun = 1";
            await new Promise((resolve) => {
              connection.query(queryPerbarui, [idakun],
                async (err, res) => {
                if (err) {
                  connection.rollback(function() {
                    connection.release();
                });
                  return resapp.status(500).json({ 
                    pesan: 'Ada kesalahan', error: hideErr(err) 
                  });
                }
                else {
                  resolve(true);
                }
              })
            });

            connection.commit(function(err) {
              if (err) {
                connection.rollback(function() {
                  connection.release();
                });
              } 
              else {
                console.log(idakun)
                connection.release();
                resolve(true);
              }
            });
          }
        });
      });
    });

    var status = 99;
    var pesan = "Anda Keluar";
    resapp.status(200).json({
      status: status,
      pesan: pesan,
    })
  },

  async gagalPost() {
    res.status(500);
  }


 
}