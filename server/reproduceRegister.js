const http = require('http');
const data = JSON.stringify({name:'Test User', email:'test_' + Date.now() + '@example.com', password:'password123'});
const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/auth/register',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
};
const req = http.request(options, (res) => {
  console.log('STATUS', res.statusCode);
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => console.log('BODY', body));
});
req.on('error', (error) => console.error('REQ ERROR', error));
req.write(data);
req.end();
