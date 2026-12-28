import { Route, Routes } from 'react-router-dom';
import Layout, { ScrollToTop } from './components/layout/Layout';
import ProtectedRoute, { RequirePermission } from './components/ui/ProtectedRoute';
import DashboardLayout from './components/dashboard/DashboardLayout';
import AdminLayout from './components/admin/AdminLayout';

/* public */
import Home from './pages/Home';
import Rentals from './pages/Rentals';
import VehicleDetail from './pages/VehicleDetail';
import Booking from './pages/Booking';
import Sales from './pages/Sales';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Branches from './pages/Branches';
import BranchDetail from './pages/BranchDetail';
import About from './pages/About';
import Contact from './pages/Contact';
import FAQ from './pages/FAQ';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import AuthCallback from './pages/AuthCallback';
import Setup from './pages/Setup';
import PaymentResult from './pages/PaymentResult';
import Terms from './pages/legal/Terms';
import Privacy from './pages/legal/Privacy';
import Cookies from './pages/legal/Cookies';
import NotFound from './pages/NotFound';

/* customer dashboard */
import DashboardOverview from './pages/dashboard/Overview';
import DashboardReservations from './pages/dashboard/Reservations';
import DashboardReservationDetail from './pages/dashboard/ReservationDetail';
import DashboardOrders from './pages/dashboard/Orders';
import DashboardOrderDetail from './pages/dashboard/OrderDetail';
import DashboardSalesOrders from './pages/dashboard/SalesOrders';
import DashboardFavorites from './pages/dashboard/Favorites';
import DashboardProfile from './pages/dashboard/Profile';
import DashboardDriver from './pages/dashboard/Driver';
import DashboardNotifications from './pages/dashboard/Notifications';
import DashboardSecurity from './pages/dashboard/Security';

/* admin */
import AdminOverview from './pages/admin/Overview';
import AdminUsers from './pages/admin/Users';
import AdminUserDetail from './pages/admin/UserDetail';
import AdminRoles from './pages/admin/Roles';
import AdminVehicles from './pages/admin/Vehicles';
import AdminVehicleEditor from './pages/admin/VehicleEditor';
import AdminTransfers from './pages/admin/Transfers';
import AdminDrivers from './pages/admin/Drivers';
import AdminReservations from './pages/admin/Reservations';
import AdminReservationDetail from './pages/admin/ReservationDetail';
import AdminSalesListings from './pages/admin/SalesListings';
import AdminEnquiries from './pages/admin/Enquiries';
import AdminSalesOrders from './pages/admin/SalesOrders';
import AdminProducts from './pages/admin/Products';
import AdminCategories from './pages/admin/Categories';
import AdminCoupons from './pages/admin/Coupons';
import AdminOrders from './pages/admin/Orders';
import AdminOrderDetail from './pages/admin/OrderDetail';
import AdminPayments from './pages/admin/Payments';
import AdminContact from './pages/admin/ContactInbox';
import AdminBranches from './pages/admin/Branches';
import AdminSettings from './pages/admin/Settings';
import AdminReports from './pages/admin/Reports';
import AdminAudit from './pages/admin/Audit';
import AdminSystem from './pages/admin/System';
import AdminBroadcast from './pages/admin/Broadcast';

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="rentals" element={<Rentals />} />
          <Route path="vehicles/:slug" element={<VehicleDetail />} />
          <Route path="book/:slug" element={<ProtectedRoute><Booking /></ProtectedRoute>} />
          <Route path="sales" element={<Sales />} />
          <Route path="products" element={<Products />} />
          <Route path="products/:slug" element={<ProductDetail />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
          <Route path="branches" element={<Branches />} />
          <Route path="branches/:slug" element={<BranchDetail />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="faq" element={<FAQ />} />
          <Route path="terms" element={<Terms />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="cookies" element={<Cookies />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="verify-email" element={<VerifyEmail />} />
          <Route path="auth/callback" element={<AuthCallback />} />
          <Route path="setup" element={<Setup />} />
          <Route path="payment/:reference" element={<PaymentResult />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route
          path="/dashboard"
          element={(
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          )}
        >
          <Route index element={<DashboardOverview />} />
          <Route path="reservations" element={<DashboardReservations />} />
          <Route path="reservations/:reference" element={<DashboardReservationDetail />} />
          <Route path="orders" element={<DashboardOrders />} />
          <Route path="orders/:reference" element={<DashboardOrderDetail />} />
          <Route path="sales-orders" element={<DashboardSalesOrders />} />
          <Route path="favorites" element={<DashboardFavorites />} />
          <Route path="profile" element={<DashboardProfile />} />
          <Route path="driver" element={<DashboardDriver />} />
          <Route path="notifications" element={<DashboardNotifications />} />
          <Route path="security" element={<DashboardSecurity />} />
        </Route>

        <Route
          path="/admin"
          element={(
            <ProtectedRoute staff>
              <AdminLayout />
            </ProtectedRoute>
          )}
        >
          <Route index element={<RequirePermission permission="reports:read"><AdminOverview /></RequirePermission>} />
          <Route path="users" element={<RequirePermission permission="users:read"><AdminUsers /></RequirePermission>} />
          <Route path="users/:id" element={<RequirePermission permission="users:read"><AdminUserDetail /></RequirePermission>} />
          <Route path="roles" element={<RequirePermission permission="roles:manage"><AdminRoles /></RequirePermission>} />
          <Route path="vehicles" element={<RequirePermission permission="vehicles:read"><AdminVehicles /></RequirePermission>} />
          <Route path="vehicles/new" element={<RequirePermission permission="vehicles:write"><AdminVehicleEditor /></RequirePermission>} />
          <Route path="vehicles/:id" element={<RequirePermission permission="vehicles:read"><AdminVehicleEditor /></RequirePermission>} />
          <Route path="transfers" element={<RequirePermission permission="fleet:manage"><AdminTransfers /></RequirePermission>} />
          <Route path="drivers" element={<RequirePermission permission="drivers:verify"><AdminDrivers /></RequirePermission>} />
          <Route path="reservations" element={<RequirePermission permission="reservations:read"><AdminReservations /></RequirePermission>} />
          <Route path="reservations/:id" element={<RequirePermission permission="reservations:read"><AdminReservationDetail /></RequirePermission>} />
          <Route path="sales/listings" element={<RequirePermission permission="sales:read"><AdminSalesListings /></RequirePermission>} />
          <Route path="sales/enquiries" element={<RequirePermission permission="sales:read"><AdminEnquiries /></RequirePermission>} />
          <Route path="sales/orders" element={<RequirePermission permission="sales:read"><AdminSalesOrders /></RequirePermission>} />
          <Route path="products" element={<RequirePermission permission="products:read"><AdminProducts /></RequirePermission>} />
          <Route path="categories" element={<RequirePermission permission="products:read"><AdminCategories /></RequirePermission>} />
          <Route path="coupons" element={<RequirePermission permission="coupons:manage"><AdminCoupons /></RequirePermission>} />
          <Route path="orders" element={<RequirePermission permission="orders:read"><AdminOrders /></RequirePermission>} />
          <Route path="orders/:id" element={<RequirePermission permission="orders:read"><AdminOrderDetail /></RequirePermission>} />
          <Route path="payments" element={<RequirePermission permission="payments:read"><AdminPayments /></RequirePermission>} />
          <Route path="contact" element={<RequirePermission permission="contact:read"><AdminContact /></RequirePermission>} />
          <Route path="branches" element={<RequirePermission permission="branches:read"><AdminBranches /></RequirePermission>} />
          <Route path="settings" element={<RequirePermission permission="settings:manage"><AdminSettings /></RequirePermission>} />
          <Route path="reports" element={<RequirePermission permission="finance:read"><AdminReports /></RequirePermission>} />
          <Route path="audit" element={<RequirePermission permission="audit:read"><AdminAudit /></RequirePermission>} />
          <Route path="system" element={<RequirePermission permission="system:read"><AdminSystem /></RequirePermission>} />
          <Route path="broadcast" element={<RequirePermission permission="notifications:manage"><AdminBroadcast /></RequirePermission>} />
        </Route>
      </Routes>
    </>
  );
}
