import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';

const isAdmin = window.location.pathname.startsWith('/admin');
const StudentApp = lazy(() => import('./app/StudentApp.jsx'));
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Suspense fallback={null}>{isAdmin ? <AdminApp /> : <StudentApp />}</Suspense>
  </React.StrictMode>
);
