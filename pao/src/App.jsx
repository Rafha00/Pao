

import './App.css'
import { Routes, Route } from 'react-router-dom'

import Login from './page/auth/Login.jsx'
import Register from './page/auth/Register.jsx'
import AuthLayout from "./layout/AuthLayout";
import Home from './page/home/index.jsx'
import About from './page/home/about.jsx'
import MfaSetup from './page/auth/MfaSetup.jsx'
import ForgotPassword from './page/auth/ForgotPassword.jsx'
import ResetPassword from './page/auth/ResetPassword.jsx'

import VerifyEmail from './page/auth/VerifyEmail.jsx'

import AdminGuard from './page/admin/AdminGuard.jsx'
import AdminLayout from './page/admin/AdminLayout.jsx'
import AdminDashboard from './page/admin/AdminDashboard.jsx'
import AdminUsers from './page/admin/AdminUsers.jsx'
import AdminAudit from './page/admin/AdminAudit.jsx'
import AdminOrders from './page/admin/AdminOrders.jsx'

import AdminProducts from "./page/admin/AdminProducts.jsx";
import RequirePermission from "./page/admin/RequirePermission.jsx";

import Products from './page/products/Products.jsx'
import Cart from './page/cart/Cart.jsx'
import Checkout from './page/cart/Checkout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import Orders, { OrderDetail } from './page/cart/Orders.jsx'

import SessionNotifier from "./components/SessionNotifier.jsx";
function App() {
  

  return (
    <>
    <SessionNotifier />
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
        <Route path="orders" element={<RequirePermission perm="orders.view"><AdminOrders /></RequirePermission>} />
        <Route path="products" element={<RequirePermission perm="products.view"><AdminProducts /></RequirePermission>} />
      </Route>
    </Route>
     
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/products" element={<Products />} />
      <Route path="/cart" element={<RequireAuth><Cart /></RequireAuth>} />
      <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
      <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
      <Route path="/orders/:id" element={<RequireAuth><OrderDetail /></RequireAuth>} />

    
    
     
    </Routes>
    </>
  )
}

export default App
