require('dotenv').config();
const { app } = require('./app');
const { env } = require('./config/env');

app.listen(env.PORT, '0.0.0.0', () => {
  // eslint-disable-next-line no-console
  console.log(`Seedup backend listening on 0.0.0.0:${env.PORT}`);
  console.log(`Access from your machine: http://localhost:${env.PORT}`);
  console.log(`Access from network: http://192.168.1.X:${env.PORT}`);
});
