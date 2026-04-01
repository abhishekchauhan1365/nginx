import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './index.css';

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [isLogin, setIsLogin] = useState(true);

  // Auth Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Dashboard State
  const [expenses, setExpenses] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');

  // Configure axios instance to use token if available
  const api = axios.create();
  api.interceptors.request.use(config => {
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  useEffect(() => {
    if (token) {
      // Very basic user parsing from jwt or local storage, but for now we just fetch data
      fetchExpenses();
      // To get notifications, we need user ID, we can get it from decoding token payload
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setUser({ id: payload.userId });
        fetchNotifications(payload.userId);
      } catch(e) { console.error('Token parsing error', e); }
    }
  }, [token]);

  const fetchExpenses = async () => {
    try {
      const res = await api.get('/api/expenses');
      setExpenses(res.data);
    } catch (err) {
      console.error('Failed to fetch expenses', err);
      if(err.response?.status === 401) logout();
    }
  };

  const fetchNotifications = async (userId) => {
    try {
      const res = await api.get(`/api/notifications/${userId}`);
      setNotifications(res.data);
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isLogin ? { email, password } : { name, email, password };
      const res = await axios.post(endpoint, payload);
      
      localStorage.setItem('token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
    } catch (err) {
      alert(err.response?.data?.msg || 'Authentication failed');
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setExpenses([]);
    setNotifications([]);
  };

  const addExpense = async (e) => {
    e.preventDefault();
    if (!title || !amount) return;
    try {
      await api.post('/api/expenses', { title, amount: Number(amount) });
      setTitle('');
      setAmount('');
      fetchExpenses();
      // Fetch notifications after a short delay since it's async in backend
      if(user?.id) setTimeout(() => fetchNotifications(user.id), 500);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteExpense = async (id) => {
    try {
      await api.delete(`/api/expenses/${id}`);
      fetchExpenses();
      if(user?.id) setTimeout(() => fetchNotifications(user.id), 500);
    } catch (err) {
      console.error(err);
    }
  };

  if (!token) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h2>{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
          <form onSubmit={handleAuth}>
            {!isLogin && (
              <div className="input-group">
                <label>Name</label>
                <input type="text" value={name} onChange={e=>setName(e.target.value)} required />
              </div>
            )}
            <div className="input-group">
              <label>Email</label>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>Password</label>
              <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn">
              {isLogin ? 'Sign In' : 'Sign Up'}
            </button>
          </form>
          <button className="toggle-auth" onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? "Don't have an account? <span>Sign up</span>" : "Already have an account? <span>Sign in</span>"}
          </button>
        </div>
      </div>
    );
  }

  const total = expenses.reduce((acc, exp) => acc + exp.amount, 0);

  return (
    <div>
      <header className="dashboard-header">
        <h1>Expense<span style={{ color: 'var(--primary)' }}>Manager</span></h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div className="notification-bell">
            <button className="btn" style={{ padding: '0.5rem 1rem', background: 'var(--card-bg)' }}
              onClick={() => setShowNotifications(!showNotifications)}>
                Notifications ({notifications.length})
            </button>
            {showNotifications && (
              <div className="notification-tray">
                <h4 style={{ marginBottom: '1rem' }}>Activity Feed</h4>
                {notifications.length === 0 ? <p>No notifications yet</p> : 
                  notifications.map(n => (
                    <div key={n._id} className="notification-item">
                      <p>{n.message}</p>
                      <small style={{ color: 'var(--text-secondary)' }}>{new Date(n.date).toLocaleString()}</small>
                    </div>
                  ))
                }
              </div>
            )}
          </div>
          <button onClick={logout} className="btn btn-danger">Logout</button>
        </div>
      </header>
      
      <main className="dashboard-grid" style={{ marginTop: '2rem' }}>
        <div className="card">
          <h2 style={{ marginBottom: '1.5rem' }}>Add Expense</h2>
          <form onSubmit={addExpense}>
            <div className="input-group">
              <label>Title</label>
              <input type="text" placeholder="e.g., Groceries" value={title} onChange={e=>setTitle(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>Amount (in USD)</label>
              <input type="number" step="0.01" min="0" placeholder="e.g., 50.00" value={amount} onChange={e=>setAmount(e.target.value)} required />
            </div>
            <button type="submit" className="btn">Add Transaction</button>
          </form>
          
          <div style={{ marginTop: '3rem', padding: '1.5rem', background: 'rgba(0,0,0,0.3)', borderRadius: '12px' }}>
            <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '0.5rem' }}>Total Spent</h3>
            <h1 style={{ fontSize: '3rem', color: 'var(--accent)' }}>${total.toFixed(2)}</h1>
          </div>
        </div>

        <div className="card">
          <h2 style={{ marginBottom: '1.5rem' }}>Recent Transactions</h2>
          {expenses.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No transactions yet. Add some expenses to get started.</p>
          ) : (
            <div className="expense-list">
              {expenses.map(exp => (
                <div key={exp._id} className="expense-item">
                  <div className="expense-info">
                    <h4>{exp.title}</h4>
                    <p>{new Date(exp.date).toLocaleDateString()}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <span className="expense-amount">${exp.amount.toFixed(2)}</span>
                    <button onClick={() => deleteExpense(exp._id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
