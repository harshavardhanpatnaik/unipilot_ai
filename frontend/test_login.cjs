const axios = require('axios');

const API_BASE = 'http://localhost:5000/api/v1';

async function testLogin() {
  try {
    // Register a new test user
    const email = `test${Date.now()}@example.com`;
    console.log(`Registering new user: ${email}`);
    const regRes = await axios.post(`${API_BASE}/auth/register`, {
      name: 'Test User',
      email: email,
      password: 'Test1234'
    }, { withCredentials: true });
    console.log('Register response:', regRes.data);
    
    // Test login
    console.log('\nTesting login...');
    const loginRes = await axios.post(`${API_BASE}/auth/login`, {
      email: email,
      password: 'Test1234'
    }, { withCredentials: true });
    console.log('Login response:', loginRes.data);
    
    // Test /auth/me
    console.log('\nTesting /auth/me...');
    const meRes = await axios.get(`${API_BASE}/auth/me`, { withCredentials: true });
    console.log('Me response:', meRes.data);
  } catch (e) {
    console.log('Error:', e.response?.data || e.message);
  }
}

testLogin();
