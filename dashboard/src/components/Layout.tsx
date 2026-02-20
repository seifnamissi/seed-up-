import { Outlet } from 'react-router-dom';
import { Sidebar } from '@components/Sidebar';
import '../styles/layout.css';

export const MainLayout = () => {
  return (
    <div className="main-layout">
      <Sidebar />
      <main className="main-content">
        <div className="content-wrapper">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
