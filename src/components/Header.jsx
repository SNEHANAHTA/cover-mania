import React, { useState, useRef } from 'react';
import { Navbar, Nav, NavDropdown, Container, Offcanvas, Badge, Button, Form } from 'react-bootstrap';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Search, ShoppingBag, Heart, Lock, X, Plus, Minus, Trash2, Menu, User, Truck } from 'lucide-react';
import { usePhones, useStoreSettings } from '../hooks/useStoreOptions';
import { productLinkQuery } from '../utils/shopFilters';
import { useSelector, useDispatch } from 'react-redux';
import { toggleCart, selectCartTotal, selectCartCount, parseUnitPrice } from '../store/cartSlice';
import { toggleWishlistDrawer, toggleWishlistAPI } from '../store/wishlistSlice';
import { useCartActions } from '../hooks/useCartActions';
import { useRemoveFromCartConfirm } from '../hooks/useRemoveFromCartConfirm';
import { useFreeShippingConfetti } from '../hooks/useFreeShippingConfetti';

import ProductImage from './ProductImage';
// The scrolling bar's messages (admin Settings). One half of the loop holds at least three messages,
// repeating short lists, and the loop is two copies of that half so it can scroll without a jump.
const announcementLoop = (messages) => {
  if (!messages.length) return [];
  let half = [...messages];
  while (half.length < 3) half = [...half, ...messages];
  return [...half, ...half];
};

const Header = () => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [brandDropdownOpen, setBrandDropdownOpen] = useState(false);
  const { brands: phoneBrands } = usePhones();
  const { shippingFee: storeShippingFee, freeShippingOver, announcements } = useStoreSettings();
  const announcementItems = announcementLoop(announcements);

  const dispatch = useDispatch();
  const token = useSelector(state => state.auth.token);
  const user = useSelector(state => state.auth.user);
  const cartItems = useSelector(state => state.cart.items);
  const isCartOpen = useSelector(state => state.cart.isOpen);
  const cartTotal = useSelector(selectCartTotal);
  const cartCount = useSelector(selectCartCount);
  const shippingFee = cartTotal >= freeShippingOver ? 0 : storeShippingFee;
  const cartConfettiCanvasRef = useRef(null);
  useFreeShippingConfetti(shippingFee === 0 && cartCount > 0, cartConfettiCanvasRef);

  const wishlistItems = useSelector(state => state.wishlist.items);
  const isWishlistOpen = useSelector(state => state.wishlist.isOpen);

  const { updateQuantity } = useCartActions();
  const { requestRemove, confirmUI } = useRemoveFromCartConfirm();

  const setIsCartOpen = (val) => dispatch(toggleCart(val));
  const setIsWishlistOpen = (val) => dispatch(toggleWishlistDrawer(val));

  const removeFromWishlist = (product) => {
    dispatch(toggleWishlistAPI(product));
  };

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?s=${encodeURIComponent(searchQuery.trim())}`);
      setIsSearchOpen(false);
      setSearchQuery('');
    }
  };

  const goToCart = () => {
    setIsCartOpen(false);
    navigate('/cart');
  };

  return (
    <>
      {announcementItems.length > 0 && (
        <div className="announcement-bar">
          <div className="announcement-content">
            {/* Messages repeat, so their position is the key; the second copy is hidden from screen readers */}
            {announcementItems.map((text, i) => (
              <span key={i} aria-hidden={i >= announcementItems.length / 2 || undefined}>{text}</span>
            ))}
          </div>
        </div>
      )}
      <Navbar bg="dark" variant="dark" className="navbar-custom sticky-top">
        <Container>
          {/* ===== Mobile Header Row (hamburger left / logo center / cart+wishlist right) ===== */}
          <div className="mobile-header-row d-flex d-lg-none align-items-center w-100">
            <button
              className="navbar-icon-btn border-0 bg-transparent p-0"
              onClick={() => setShowMobileMenu(true)}
              aria-label="Open menu"
            >
              <Menu size={26} />
            </button>

            <Link to="/" className="mobile-logo-center">
              <img src="/logo.png" alt="CoverMania" className="logo-mobile" />
            </Link>

            <div className="d-flex align-items-center gap-3">
              <div className="position-relative navbar-icon-btn" onClick={() => setIsWishlistOpen(true)}>
                <Heart size={20} fill={wishlistItems.length > 0 ? 'var(--clr-secondary)' : 'none'} color={wishlistItems.length > 0 ? 'var(--clr-secondary)' : 'currentColor'} />
                {wishlistItems.length > 0 && (
                  <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle" style={{ fontSize: '0.65rem' }}>
                    {wishlistItems.length}
                  </Badge>
                )}
              </div>
              <div className="position-relative navbar-icon-btn" onClick={() => setIsCartOpen(true)}>
                <ShoppingBag size={20} />
                {cartCount > 0 && (
                  <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle" style={{ fontSize: '0.65rem' }}>
                    {cartCount}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* ===== Desktop Header Row ===== */}
          <div className="d-none d-lg-flex align-items-center w-100 justify-content-between">
            <Navbar.Brand as={Link} to="/" className="mb-0"><img src="/logo.png" alt="CoverMania" className="logo-desktop" /></Navbar.Brand>

            <Nav className="align-items-center">
              <Nav.Link as={Link} to="/" className={location.pathname === '/' ? 'fw-bold' : ''}>Home</Nav.Link>
              <Nav.Link as={Link} to="/shop" className={location.pathname === '/shop' ? 'fw-bold' : ''}>Shop</Nav.Link>
              <NavDropdown title="Explore by brand" id="desktopNavbarDropdown" show={brandDropdownOpen}
                onMouseEnter={() => setBrandDropdownOpen(true)}
                onMouseLeave={() => setBrandDropdownOpen(false)}
              >
                {phoneBrands.map((brand) => (
                  <NavDropdown.Item as={Link} to={`/shop?${productLinkQuery({ brand })}`} key={brand}>
                    {brand}
                  </NavDropdown.Item>
                ))}
              </NavDropdown>
              <Nav.Link as={Link} to="/about" className={location.pathname === '/about' ? 'fw-bold' : ''}>About Us</Nav.Link>
              {user?.is_admin && (
                <Nav.Link as={Link} to="/admin" className={location.pathname.startsWith('/admin') ? 'fw-bold' : ''} style={{ color: 'var(--clr-secondary)' }}>Admin</Nav.Link>
              )}
            </Nav>

            <div className="d-flex align-items-center navbar-icons gap-3">
              {token ? (
                <Link to="/account" className="navbar-profile-avatar" title="My Account">
                  {user?.name ? user.name.charAt(0).toUpperCase() : <Lock size={16} />}
                </Link>
              ) : (
                <Link to="/account" className="btn-login-pill">
                  <Lock size={16} />
                  Log In
                </Link>
              )}

              {/* Wishlist Icon */}
              <div
                className="position-relative navbar-icon-btn"
                onClick={() => setIsWishlistOpen(true)}
              >
                <Heart size={20} fill={wishlistItems.length > 0 ? 'var(--clr-secondary)' : 'none'} color={wishlistItems.length > 0 ? 'var(--clr-secondary)' : 'currentColor'} />
                {wishlistItems.length > 0 && (
                  <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle" style={{ fontSize: '0.65rem' }}>
                    {wishlistItems.length}
                  </Badge>
                )}
              </div>

              {/* Cart Icon */}
              <div
                className="position-relative navbar-icon-btn"
                onClick={() => setIsCartOpen(true)}
              >
                <ShoppingBag size={20} />
                {cartCount > 0 && (
                  <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle" style={{ fontSize: '0.65rem' }}>
                    {cartCount}
                  </Badge>
                )}
              </div>

              {/* Search Icon */}
              <div className="navbar-icon-btn" onClick={() => setIsSearchOpen(true)}>
                <Search size={20} />
              </div>
            </div>
          </div>
        </Container>
      </Navbar>

      {/* Mobile Menu (hamburger) */}
      <Offcanvas show={showMobileMenu} onHide={() => setShowMobileMenu(false)} placement="start">
        <Offcanvas.Header closeButton>
          <Offcanvas.Title>Menu</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          <Nav className="flex-column gap-2">
            <Nav.Link as={Link} to="/" onClick={() => setShowMobileMenu(false)} className={location.pathname === '/' ? 'fw-bold' : ''}>Home</Nav.Link>
            <Nav.Link as={Link} to="/shop" onClick={() => setShowMobileMenu(false)} className={location.pathname === '/shop' ? 'fw-bold' : ''}>Shop</Nav.Link>
            <NavDropdown title="Explore by brand" id="mobileNavbarDropdown">
              {phoneBrands.map((brand) => (
                <NavDropdown.Item as={Link} to={`/shop?${productLinkQuery({ brand })}`} key={brand} onClick={() => setShowMobileMenu(false)}>
                  {brand}
                </NavDropdown.Item>
              ))}
            </NavDropdown>
            <Nav.Link as={Link} to="/about" onClick={() => setShowMobileMenu(false)} className={location.pathname === '/about' ? 'fw-bold' : ''}>About Us</Nav.Link>
            {user?.is_admin && (
              <Nav.Link as={Link} to="/admin" onClick={() => setShowMobileMenu(false)} className={location.pathname.startsWith('/admin') ? 'fw-bold' : ''} style={{ color: 'var(--clr-secondary)' }}>Admin Panel</Nav.Link>
            )}
          </Nav>
        </Offcanvas.Body>
      </Offcanvas>

      {/* Mobile Bottom Tab Bar */}
      <div className="mobile-bottom-tabs d-lg-none">
        <Link to="/shop" className={`mobile-tab ${location.pathname === '/shop' ? 'active' : ''}`}>
          <ShoppingBag size={22} />
          <span>Shop</span>
        </Link>
        <button className="mobile-tab" onClick={() => setIsSearchOpen(true)}>
          <Search size={22} />
          <span>Search</span>
        </button>
        <Link to="/account" className={`mobile-tab ${location.pathname === '/account' ? 'active' : ''}`}>
          {token ? (
            <span className="mobile-tab-avatar">{user?.name ? user.name.charAt(0).toUpperCase() : <User size={16} />}</span>
          ) : (
            <User size={22} />
          )}
          <span>{token ? 'Profile' : 'Log In'}</span>
        </Link>
      </div>

      {/* Cart Drawer */}
      <Offcanvas show={isCartOpen} onHide={() => setIsCartOpen(false)} placement="end">
        <canvas ref={cartConfettiCanvasRef} className="cart-confetti-canvas" aria-hidden="true" />
        <Offcanvas.Header closeButton className="border-bottom border-dark border-2">
          <Offcanvas.Title className="fw-bold text-uppercase">Your Cart ({cartCount})</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className="d-flex flex-column">
          {cartItems.length === 0 ? (
            <div className="text-center mt-5">
              <ShoppingBag size={48} className="mb-3 opacity-25" />
              <p className="fw-bold mb-1">Your cart is currently empty.</p>
              <p className="small text-secondary mb-4">Looks like you haven't added anything yet.</p>
              <Button as={Link} to="/shop" onClick={() => setIsCartOpen(false)} className="btn-primary-custom">
                Shop Now
              </Button>
            </div>
          ) : (
            <>
              <div className="flex-grow-1 overflow-auto">
                {cartItems.map((item, index) => (
                  <div key={index} className="d-flex mb-4 pb-3 border-bottom border-2">
                    <Link to={`/product/${item.id}`} onClick={() => setIsCartOpen(false)} className="flex-shrink-0">
                      <ProductImage src={item.image} size="thumb" alt={item.title} className="drawer-item-img border border-dark border-2 rounded me-3" />
                    </Link>
                    <div className="flex-grow-1 min-w-0">
                      <h6 className="fw-bold mb-1 text-truncate">{item.title}</h6>
                      <small className="text-secondary d-block mb-1">{item.brand} · {item.model}</small>
                      <small className="d-block mb-2" style={{color: 'var(--clr-primary)'}}>{item.coverType}</small>
                      <div className="fw-bold mb-2" style={{color: 'var(--clr-secondary)'}}>
                        ₹{parseUnitPrice(item.priceRange).toFixed(2)} x {item.quantity} = ₹{(parseUnitPrice(item.priceRange) * item.quantity).toFixed(2)}
                      </div>

                      {/* Quantity Controls */}
                      <div className="d-flex align-items-center gap-2">
                        <div className="d-flex align-items-center border border-dark border-2 rounded" style={{boxShadow: '2px 2px 0px var(--clr-dark)'}}>
                          <button 
                            onClick={() => updateQuantity(index, item.quantity - 1)}
                            className="btn btn-sm px-2 py-1 border-0 fw-bold"
                            disabled={item.quantity <= 1}
                          >
                            <Minus size={14} />
                          </button>
                          <span className="px-3 fw-bold border-start border-end border-dark">{item.quantity}</span>
                          <button 
                            onClick={() => updateQuantity(index, item.quantity + 1)}
                            className="btn btn-sm px-2 py-1 border-0 fw-bold"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                        <button
                          onClick={() => requestRemove(index)}
                          className="btn btn-sm text-danger p-1 ms-auto"
                          title="Remove item"
                          aria-label={`Remove ${item.title} from cart`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-top border-dark border-2 pt-3 mt-auto">
                <div className="d-flex justify-content-between mb-2 fw-bold">
                  <span>Subtotal</span>
                  <span>₹{cartTotal.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between mb-2 fw-bold">
                  <span className="d-flex align-items-center gap-1"><Truck size={14} /> Shipping</span>
                  <span style={{color: shippingFee === 0 ? 'var(--clr-primary)' : 'inherit'}}>
                    {shippingFee === 0 ? 'FREE' : `₹${shippingFee.toFixed(2)}`}
                  </span>
                </div>

                <div className="free-shipping-progress">
                  <div className="free-shipping-progress-track">
                    <div
                      className={`free-shipping-progress-fill${shippingFee === 0 ? ' is-complete' : ''}`}
                      style={{ width: `${Math.min(100, (cartTotal / freeShippingOver) * 100)}%` }}
                    />
                  </div>
                  <div
                    className="free-shipping-progress-truck"
                    style={{ left: `clamp(15px, ${Math.min(100, (cartTotal / freeShippingOver) * 100)}%, calc(100% - 15px))` }}
                  >
                    <Truck size={15} />
                  </div>
                </div>

                <div className="d-flex justify-content-between mb-2 fw-bold fs-5 border-top border-dark border-2 pt-2">
                  <span>Total</span>
                  <span style={{color: 'var(--clr-secondary)'}}>₹{(cartTotal + shippingFee).toFixed(2)}</span>
                </div>
                <p className="small text-center mb-3 fw-bold" style={{color: shippingFee === 0 ? 'var(--clr-primary)' : 'var(--clr-secondary)'}}>
                  {shippingFee === 0 ? "✓ You've unlocked Free Shipping!" : `Add ₹${(freeShippingOver - cartTotal).toFixed(2)} more for Free Shipping.`}
                </p>
                <div className="d-grid">
                  <Button className="btn-primary-custom" size="lg" style={{fontSize: '1.1rem'}} onClick={goToCart}>
                    View Cart &amp; Checkout
                  </Button>
                </div>
              </div>
            </>
          )}
        </Offcanvas.Body>
      </Offcanvas>

      {/* Wishlist Drawer */}
      <Offcanvas show={isWishlistOpen} onHide={() => setIsWishlistOpen(false)} placement="end">
        <Offcanvas.Header closeButton className="border-bottom border-dark border-2">
          <Offcanvas.Title className="fw-bold text-uppercase">
            <Heart size={20} className="me-2" fill="var(--clr-secondary)" color="var(--clr-secondary)" />
            Wishlist ({wishlistItems.length})
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className="d-flex flex-column">
          {wishlistItems.length === 0 ? (
            <div className="text-center mt-5">
              <Heart size={48} className="mb-3 opacity-25" />
              <p className="fw-bold mb-1">Your wishlist is empty.</p>
              <p className="small text-secondary mb-4">Save your favorite items here for later!</p>
              <Button as={Link} to="/shop" onClick={() => setIsWishlistOpen(false)} className="btn-primary-custom">
                Browse Products
              </Button>
            </div>
          ) : (
            <div className="flex-grow-1 overflow-auto">
              {wishlistItems.map((item) => (
                <div key={item.id} className="d-flex mb-4 pb-3 border-bottom border-2">
                  <Link to={`/product/${item.id}`} onClick={() => setIsWishlistOpen(false)} className="flex-shrink-0">
                    <ProductImage src={item.image} size="thumb" alt={item.title} className="drawer-item-img border border-dark border-2 rounded me-3" />
                  </Link>
                  <div className="flex-grow-1 min-w-0">
                    <h6 className="fw-bold mb-1">{item.title}</h6>
                    <div className="fw-bold mb-3" style={{color: 'var(--clr-secondary)'}}>{item.priceRange}</div>
                    <div className="d-flex gap-2">
                      <Button 
                        as={Link} 
                        to={`/product/${item.id}`} 
                        onClick={() => setIsWishlistOpen(false)}
                        className="btn-outline-dark btn-sm fw-bold" 
                        style={{fontSize: '0.8rem', padding: '0.4rem 0.8rem !important'}}
                      >
                        View Product
                      </Button>
                      <button 
                        onClick={() => removeFromWishlist(item)}
                        className="btn btn-sm text-danger p-1 ms-auto"
                        title="Remove from wishlist"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Offcanvas.Body>
      </Offcanvas>

      {/* Search Overlay */}
      {isSearchOpen && (
        <div className="search-overlay d-flex align-items-center justify-content-center">
          <button className="search-close border-0 bg-transparent text-white" onClick={() => setIsSearchOpen(false)}>
            <X size={32} />
          </button>
          <div className="container" style={{maxWidth: '800px'}}>
            <Form onSubmit={handleSearch} className="position-relative">
              <Form.Control
                autoFocus
                type="text"
                placeholder="Search..."
                className="search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="search-submit border-0 bg-transparent">
                <Search size={24} color="white" />
              </button>
            </Form>
          </div>
        </div>
      )}

      {confirmUI}
    </>
  );
};

export default Header;
