

import './App.css'
import { Routes, Route } from 'react-router-dom'

import Login from './page/auth/Login.jsx'
import Register from './page/auth/Register.jsx'
import AuthLayout from "./layout/AuthLayout";
import Home from './page/home/index.jsx'
import MfaSetup from './page/auth/MfaSetup.jsx'
import ForgotPassword from './page/auth/ForgotPassword.jsx'
import ResetPassword from './page/auth/ResetPassword.jsx'

import VerifyEmail from './page/auth/VerifyEmail.jsx'

import AdminGuard from './page/admin/AdminGuard.jsx'
import AdminLayout from './page/admin/AdminLayout.jsx'
import AdminDashboard from './page/admin/AdminDashboard.jsx'
import AdminUsers from './page/admin/AdminUsers.jsx'
import AdminAudit from './page/admin/AdminAudit.jsx'

function App() {
  

  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />  
        <Route path="/mfa-setup" element={<MfaSetup />} />
       <Route path="/verify-email" element={<VerifyEmail />} />
      </Route>

      <Route path="/admin" element={<AdminGuard />}>
      <Route element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="audit" element={<AdminAudit />} />
      </Route>
    </Route>
     
      <Route path="/" element={<Home />} />
    
     
    </Routes>
  )
}

export default App
