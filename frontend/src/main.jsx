import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import CustomerAppointmentPage from './pages/CustomerAppointmentPage';
import './assets/css/styles.css';

const RootApp = import.meta.env.VITE_APP_MODE === 'customer' ? CustomerAppointmentPage : App;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RootApp />
  </React.StrictMode>,
);
