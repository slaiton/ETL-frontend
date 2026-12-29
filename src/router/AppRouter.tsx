import { BrowserRouter, Routes, Route } from "react-router-dom";
import { PrivateRoute } from "../ui/PrivateRoute";
import Layout from "../components/Layout/Layout";
import Home from "../features/home/Pages/Home";
import Dashboard from "../features/dashboard/Pages/Dashboard";
import Reports from "../features/reports/Pages/Reports";
import Certificates from "../features/certificates/Pages/Certificates";
import CertificateCancellation from"../features/certificates/Pages/CertificateCancellation";
import CertificatesBasic from "../features/certificates/Pages/CertificatesBasic";
import Policies from "../features/policies/Pages/Policies";
import UsersPage from "../features/users/Pages/Users";
import RolesPage from "../features/roles/Pages/Roles";
import Invoices from "../pages/Invoices";
import Login from "../pages/Login";
import Logout from "../pages/Logout";
import { POLICIES_ACCESS_MODULES } from "../models/roles.model";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/logout" element={<Logout />} />

          <Route path="/home" element={
            <PrivateRoute><Home /></PrivateRoute>
          } />
          <Route path="/" element={
            <PrivateRoute module="dashboard"><Dashboard /></PrivateRoute>
          } />
          <Route path="/reports" element={
            <PrivateRoute module="reports"><Reports /></PrivateRoute>
          } />
          <Route path="/certificates" element={
            <PrivateRoute module="certificates"><Certificates /></PrivateRoute>
          } />
          <Route path="/certificates/cancellation"element={
            <PrivateRoute module="certificates"><CertificateCancellation /></PrivateRoute>
          }
          />
          <Route path="/certificates/basic" element={
            <PrivateRoute module={["certificates_basic", "certificates"]}><CertificatesBasic /></PrivateRoute>
          } />
          <Route path="/policies" element={
            <PrivateRoute module={POLICIES_ACCESS_MODULES}><Policies /></PrivateRoute>
          } />
          <Route path="/invoices" element={
            <PrivateRoute module="invoices"><Invoices /></PrivateRoute>
          } />
          <Route path="/users" element={
            <PrivateRoute module="users"><UsersPage /></PrivateRoute>
          } />
          <Route path="/roles" element={
            <PrivateRoute module="roles"><RolesPage /></PrivateRoute>
          } />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
