import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createRazorpayOrder, verifyPayment } from '../store/checkoutSlice';
import { loadRazorpayScript } from '../utils/loadRazorpay';

// Pays for the cart through Razorpay: our server prices the cart (coupon and shipping included) and
// creates a Razorpay order for that amount, Razorpay's popup takes the payment, then the server
// verifies the signature and turns what it priced into a CoverMania order.
// `error` is whichever step failed last (order creation, verification, or the popup itself).
export function useRazorpayCheckout({ count, address, couponCode }) {
  const dispatch = useDispatch();
  const { creatingOrder, createOrderError, verifying, verifyError } = useSelector((state) => state.checkout);
  const [paymentError, setPaymentError] = useState('');

  const pay = async () => {
    setPaymentError('');
    const orderResult = await dispatch(createRazorpayOrder({ couponCode, address }));
    if (!createRazorpayOrder.fulfilled.match(orderResult)) return;

    const { orderId, amount, currency, keyId } = orderResult.payload;
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded) {
      setPaymentError('Could not load Razorpay checkout. Check your internet connection and try again.');
      return;
    }

    const rzp = new window.Razorpay({
      key: keyId,
      amount,
      currency,
      order_id: orderId,
      name: 'CoverMania',
      description: `Order for ${count} item(s)`,
      image: '/logo.png',
      prefill: { name: address.full_name, contact: address.phone },
      theme: { color: '#FF4A7A' },
      handler: (response) => {
        dispatch(verifyPayment({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        }));
      },
      modal: {
        ondismiss: () => setPaymentError("Payment was cancelled. You can try again whenever you're ready."),
      },
    });

    rzp.on('payment.failed', (resp) => {
      setPaymentError(resp.error?.description || 'Payment failed. Please try again.');
    });

    rzp.open();
  };

  return {
    pay,
    creatingOrder,
    verifying,
    error: createOrderError || verifyError || paymentError,
  };
}
