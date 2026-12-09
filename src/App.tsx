import React, { useState } from 'react';
import { LoginScreen } from './components/auth/LoginScreen';
import { CitizensModule } from './components/citizens/CitizensModule';
import { ComplaintDetailsView } from './components/complaints/ComplaintDetailsView';
import { ComplaintFormView } from './components/complaints/ComplaintFormView';
import { ComplaintsModule } from './components/complaints/ComplaintsModule';
import { AdminDashboard } from './components/dashboard/AdminDashboard';
import { CitizenDashboard } from './components/dashboard/CitizenDashboard';
import { DepartmentDashboard } from './components/dashboard/DepartmentDashboard';
import { DepartmentsModule } from './components/departments/DepartmentsModule';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { NotificationsModule } from './components/notifications/NotificationsModule';
import { ReportsModule } from './components/reports/ReportsModule';
import { PublicServicesModule } from './components/services/PublicServicesModule';
import { ProfileModule } from './components/settings/ProfileModule';
import { SettingsModule } from './components/settings/SettingsModule';
import { StaffModule } from './components/staff/StaffModule';
import { TrackingPortal } from './components/tracking/TrackingPortal';
import { ToastContainer } from './components/ui/ToastContainer';
import { CivicFlowProvider, useCivicFlow } from './context/CivicFlowContext';

const CivicFlowShell: React.FC = () => {
  const { currentUser, activeModule } = useCivicFlow();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (!currentUser) {
    return (
      <>
        <LoginScreen />
        <ToastContainer />
      </>
    );
  }

  const renderOverview = () => {
    if (currentUser.role === 'Department Manager') return <DepartmentDashboard />;
    if (currentUser.role === 'Citizen') return <CitizenDashboard />;
    return <AdminDashboard />;
  };

  const renderModule = () => {
    switch (activeModule) {
      case 'overview':
        return renderOverview();
      case 'citizens':
        return currentUser.role === 'Administrator' ? <CitizensModule /> : renderOverview();
      case 'complaints':
        return <ComplaintsModule />;
      case 'register-complaint':
        return <ComplaintFormView />;
      case 'complaint-details':
        return <ComplaintDetailsView />;
      case 'departments':
        return currentUser.role === 'Citizen' ? renderOverview() : <DepartmentsModule />;
      case 'staff':
        return currentUser.role === 'Citizen' ? renderOverview() : <StaffModule />;
      case 'public-services':
        return <PublicServicesModule />;
      case 'tracking':
        return <TrackingPortal />;
      case 'reports':
        return currentUser.role === 'Citizen' ? renderOverview() : <ReportsModule />;
      case 'notifications':
        return <NotificationsModule />;
      case 'settings':
        return <SettingsModule />;
      case 'profile':
        return <ProfileModule />;
      default:
        return renderOverview();
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FB] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {renderModule()}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <CivicFlowProvider>
      <CivicFlowShell />
    </CivicFlowProvider>
  );
}
