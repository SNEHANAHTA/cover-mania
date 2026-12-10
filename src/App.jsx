import React, { Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProducts } from './store/productsSlice';
import { syncCart } from './store/cartSlice';
import { syncWishlist } from './store/wishlistSlice';
import { fetchCurrentUser } from './store/authSlice';
import { fetchOptions } from './store/optionsSlice';
import Header from './components/Header';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import useScrollReveal, { isStaticPage } from './hooks/useScrollReveal';

const Home = React.lazy(() => import('./pages/Home'));
const About = React.lazy(() => import('./pages/About'));
const Shop = React.lazy(() => import('./pages/Shop'));
const Cart = React.lazy(() => import('./pages/Cart'));
const CheckoutAddress = React.lazy(() => import('./pages/CheckoutAddress'));
const CheckoutPayment = React.lazy(() => import('./pages/CheckoutPayment'));
const ProductDetails = React.lazy(() => import('./pages/ProductDetails'));
const Account = React.lazy(() => import('./pages/Account'));
const Contact = React.lazy(() => import('./pages/Contact'));
const RefundPolicy = React.lazy(() => import('./pages/RefundPolicy'));
const ShippingPolicy = React.lazy(() => import('./pages/ShippingPolicy'));
const TermsConditions = React.lazy(() => import('./pages/TermsConditions'));
const CookiePolicy = React.lazy(() => import('./pages/CookiePolicy'));
const Register = React.lazy(() => import('./pages/Register'));
const SearchResults = React.lazy(() => import('./pages/SearchResults'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const AdminLayout = React.lazy(() => import('./pages/admin/AdminLayout'));
const AdminDashboard = React.lazy(() => import('./pages/admin/AdminDashboard'));
const AdminProducts = React.lazy(() => import('./pages/admin/AdminProducts'));
const AdminOrders = React.lazy(() => import('./pages/admin/AdminOrders'));
const AdminPhoneModels = React.lazy(() => import('./pages/admin/AdminPhoneModels'));
const AdminCategories = React.lazy(() => import('./pages/admin/AdminCategories'));
const AdminOrderDetail = React.lazy(() => import('./pages/admin/AdminOrderDetail'));
const AdminProductionSheet = React.lazy(() => import('./pages/admin/AdminProductionSheet'));
const AdminCustomers = React.lazy(() => import('./pages/admin/AdminCustomers'));
const AdminCoupons = React.lazy(() => import('./pages/admin/AdminCoupons'));
const AdminSettings = React.lazy(() => import('./pages/admin/AdminSettings'));
const AdminReviews = React.lazy(() => import('./pages/admin/AdminReviews'));
const AdminMessages = React.lazy(() => import('./pages/admin/AdminMessages'));
const AdminReports = React.lazy(() => import('./pages/admin/AdminReports'));

// Loading component
const PageLoader = () => (
  <div className="d-flex justify-content-center align-items-center" style={{ height: '60vh' }}>
    <div className="spinner-border text-primary" role="status">
      <span className="visually-hidden">Loading...</span>
    </div>
  </div>
);

function AppShell() {
  const dispatch = useDispatch();
  const location = useLocation();
  const token = useSelector((state) => state.auth.token);
  const isAdmin = location.pathname.startsWith('/admin');
  useScrollReveal(location.pathname);

  useEffect(() => {
    // Initial data fetches mapping to API
    dispatch(fetchProducts());
    dispatch(fetchOptions());
    if (token) dispatch(fetchCurrentUser());
  }, [dispatch]);

  // The cart and wishlist follow the login: a guest's items move into the account, logging out
  // empties them. A guest's are kept in this browser, so they survive a refresh (store/guestStorage.js).
  useEffect(() => {
    dispatch(syncCart());
    dispatch(syncWishlist());
  }, [dispatch, token]);

  return (
    <div className="d-flex flex-column min-vh-100">
      {!isAdmin && <Header />}
      <main className={isAdmin ? '' : 'flex-grow-1'}>
        {/* Keyed by page so each one fades in on navigation (admin keeps one key so its layout isn't remounted).
            Product pages don't fade: they open instantly. */}
        <div key={isAdmin ? 'admin' : location.pathname} className={isAdmin || isStaticPage(location.pathname) ? undefined : 'page-enter'}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<CheckoutAddress />} />
            <Route path="/checkout/payment" element={<CheckoutPayment />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/product/:id" element={<ProductDetails />} />
            <Route path="/account" element={<Account />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/refund" element={<RefundPolicy />} />
            <Route path="/shipping" element={<ShippingPolicy />} />
            <Route path="/terms" element={<TermsConditions />} />
            <Route path="/cookie" element={<CookiePolicy />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="orders/production" element={<AdminProductionSheet />} />
              <Route path="orders/:id" element={<AdminOrderDetail />} />
              <Route path="phone-models" element={<AdminPhoneModels />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="customers" element={<AdminCustomers />} />
              <Route path="coupons" element={<AdminCoupons />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="messages" element={<AdminMessages />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
          </Routes>
        </Suspense>
        </div>
      </main>
      {!isAdmin && <Footer />}
    </div>
  );
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <AppShell />
    </Router>
  );
}

export default App;
