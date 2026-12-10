import { useEffect } from 'react';
import { Alert, Button, Col, Row, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import CheckoutLayout from '../components/checkout/CheckoutLayout';
import CheckoutOrderSummary from '../components/checkout/CheckoutOrderSummary';
import OrderConfirmed from '../components/checkout/OrderConfirmed';
import RazorpayPayCard from '../components/checkout/RazorpayPayCard';
import ShippingToCard from '../components/checkout/ShippingToCard';
import { useCartTotals } from '../hooks/useCartTotals';
import { useRazorpayCheckout } from '../hooks/useRazorpayCheckout';
import { selectCartReady } from '../store/cartSlice';
import { clearCheckoutState, fetchQuote, setCoupon } from '../store/checkoutSlice';
import { formatPrice } from '../utils/format';
import './Checkout.css';

const CheckoutPayment = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const token = useSelector((state) => state.auth.token);
  const { address, completedOrder, coupon, quote, quoteLoading, quoteError } = useSelector((state) => state.checkout);
  const { count, items: cartItems } = useCartTotals();
  const cartReady = useSelector(selectCartReady);
  const couponCode = coupon?.code || '';
  const { pay, creatingOrder, verifying, error } = useRazorpayCheckout({ count, address, couponCode });

  // Needs a login, a chosen address and a non-empty cart (once it has loaded); a finished order is shown regardless
  useEffect(() => {
    if (!token) { navigate('/account', { replace: true, state: { from: '/checkout' } }); return; }
    if (!address && !completedOrder) { navigate('/checkout'); return; }
    if (cartReady && count === 0 && !completedOrder) navigate('/cart');
  }, [token, address, count, cartReady, completedOrder, navigate]);

  // The total comes from the server (today's prices, the coupon and shipping); asked again when the cart changes
  useEffect(() => {
    if (token && address && !completedOrder && count > 0) dispatch(fetchQuote(couponCode));
  }, [dispatch, token, address, completedOrder, count, couponCode, cartItems]);

  const continueShopping = () => {
    dispatch(clearCheckoutState());
    navigate('/shop');
  };

  if (completedOrder) {
    return <OrderConfirmed orderNumber={completedOrder.orderNumber} onContinueShopping={continueShopping} />;
  }

  if (!address) return null;

  const busy = creatingOrder || verifying;
  // Lines whose design isn't made in that cover type any more: the server won't take payment for them
  const blocked = quote?.items.filter((item) => item.problem) || [];
  let payLabel = quote ? `Pay ${formatPrice(quote.total)} with Razorpay` : 'Pay with Razorpay';
  if (creatingOrder) payLabel = 'Starting Payment...';
  else if (verifying) payLabel = 'Verifying Payment...';

  return (
    <CheckoutLayout step="payment" title="Payment">
      <Row className="gy-4">
        <Col lg={8} className="order-2 order-lg-1">
          <ShippingToCard address={address} />
          {quote?.couponError && (
            <Alert variant="warning" className="fw-bold d-flex flex-wrap align-items-center justify-content-between gap-2">
              <span>Coupon {couponCode} can&apos;t be used: {quote.couponError}</span>
              <Button size="sm" variant="ink" onClick={() => dispatch(setCoupon(null))}>Continue without it</Button>
            </Alert>
          )}
          {blocked.length > 0 && (
            <Alert variant="danger" className="fw-bold d-flex flex-wrap align-items-center justify-content-between gap-2">
              <span>
                {blocked.map((item) => `${item.title} (${item.coverType})`).join(', ')}{' '}
                can&apos;t be made that way any more. Please change {blocked.length === 1 ? 'it' : 'them'} in your cart.
              </span>
              <Button size="sm" variant="ink" onClick={() => navigate('/cart')}>Go to cart</Button>
            </Alert>
          )}
          {quoteError && <Alert variant="danger" className="fw-bold">{quoteError}</Alert>}
          {error && <Alert variant="danger" className="fw-bold">{error}</Alert>}
          <RazorpayPayCard
            label={payLabel}
            disabled={busy || !quote || quoteLoading || Boolean(quote?.couponError) || blocked.length > 0}
            onPay={pay}
          />
        </Col>

        <Col lg={4} className="order-1 order-lg-2">
          {quote ? (
            <CheckoutOrderSummary
              items={quote.items}
              subtotal={quote.subtotal}
              discount={quote.discount}
              couponCode={quote.coupon?.code}
              shippingFee={quote.shippingFee}
              total={quote.total}
            />
          ) : (
            <div className="order-card d-flex justify-content-center py-5">
              <Spinner animation="border" role="status"><span className="visually-hidden">Loading your total…</span></Spinner>
            </div>
          )}
        </Col>
      </Row>
    </CheckoutLayout>
  );
};

export default CheckoutPayment;
