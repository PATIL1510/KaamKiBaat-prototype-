import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { BusinessProvider } from './context/BusinessContext';
import { VoiceProvider } from './context/VoiceContext';
import { Layout } from './components/layout/Layout';
import { DashboardView } from './views/DashboardView';
import { InventoryView } from './views/InventoryView';
import { SalesView } from './views/SalesView';
import { UdhaarView } from './views/UdhaarView';
import { CustomersView } from './views/CustomersView';
import { RemindersView } from './views/RemindersView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <BusinessProvider>
          <VoiceProvider>
            <Layout>
              <Routes>
                <Route path="/" element={<DashboardView />} />
                <Route path="/inventory" element={<InventoryView />} />
                <Route path="/sales" element={<SalesView />} />
                <Route path="/udhaar" element={<UdhaarView />} />
                <Route path="/customers" element={<CustomersView />} />
                <Route path="/reminders" element={<RemindersView />} />
                <Route path="/reports" element={<ReportsView />} />
                <Route path="/settings" element={<SettingsView />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </VoiceProvider>
        </BusinessProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
