import { useEffect } from 'react';

const DashboardPage = () => {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');

    if (token) {
      localStorage.setItem('authToken', token);

      window.history.replaceState({}, document.title, '/dashboard');
    }
  }, []);

  return (
    <div style={{ padding: '40px', textAlign: 'center' }}>
      <h1 style={{ fontSize: '32px', marginBottom: '16px' }}>🎉 Вітаємо в системі!</h1>
    </div>
  );
};

export default DashboardPage;
