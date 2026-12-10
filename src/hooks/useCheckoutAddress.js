import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { selectCartCount, selectCartReady } from '../store/cartSlice';
import { fetchAddresses, createAddress, updateAddress, deleteAddress } from '../store/addressSlice';
import { setCheckoutAddress } from '../store/checkoutSlice';
import { addressSearchText } from '../components/checkout/addressFormat';

const EMPTY_FORM = { full_name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', is_default: false };

// Editable copy of a saved address (the API sends a missing line 2 as null)
const toForm = (address) => ({
  full_name: address.full_name,
  phone: address.phone,
  line1: address.line1,
  line2: address.line2 || '',
  city: address.city,
  state: address.state,
  pincode: address.pincode,
  is_default: address.is_default,
});

// State and actions for the checkout address step: pick a saved address, or add / edit / delete one.
export function useCheckoutAddress() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const token = useSelector((state) => state.auth.token);
  const cartCount = useSelector(selectCartCount);
  const cartReady = useSelector(selectCartReady);
  const chosen = useSelector((state) => state.checkout.address);
  const { items: addresses, loading, saving, error } = useSelector((state) => state.addresses);

  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState(null); // null = list view; 'add' | 'edit'
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // With no saved addresses, the form is all there is to show
  const showForm = mode !== null || addresses.length === 0;
  // Until the shopper picks one: the address chosen earlier (e.g. coming back from payment), else the first
  const chosenId = addresses.some((a) => a.id === chosen?.id) ? chosen.id : null;
  const activeId = selectedId ?? chosenId ?? addresses[0]?.id ?? null;
  const activeAddress = addresses.find((a) => a.id === activeId);
  // The map follows the form while it's open, otherwise the selected address
  const mapQuery = showForm ? addressSearchText(form) : activeAddress ? addressSearchText(activeAddress) : '';

  useEffect(() => {
    if (!token) { navigate('/account', { replace: true, state: { from: '/checkout' } }); return; }
    dispatch(fetchAddresses());
  }, [token, dispatch, navigate]);

  // An empty cart goes back to the cart page, but only once it has loaded (after a refresh it starts empty)
  useEffect(() => {
    if (token && cartReady && cartCount === 0) navigate('/cart');
  }, [token, cartReady, cartCount, navigate]);

  const select = (id) => {
    setSelectedId(id);
    setMode(null);
  };

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setMode('add');
  };

  const openEdit = (address) => {
    setForm(toForm(address));
    setEditingId(address.id);
    setMode('edit');
  };

  const closeForm = () => {
    setMode(null);
    setEditingId(null);
  };

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const goToPayment = (address) => {
    dispatch(setCheckoutAddress(address));
    navigate('/checkout/payment');
  };

  // Editing saves and returns to the list; a new address goes straight on to payment
  const submitForm = async () => {
    if (editingId) {
      const result = await dispatch(updateAddress({ id: editingId, ...form }));
      if (updateAddress.fulfilled.match(result)) {
        setSelectedId(result.payload.id);
        closeForm();
      }
      return;
    }

    const result = await dispatch(createAddress(form));
    if (createAddress.fulfilled.match(result)) goToPayment(result.payload);
  };

  const continueWithSelected = () => {
    if (activeAddress) goToPayment(activeAddress);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const result = await dispatch(deleteAddress(deleteTarget.id));
    if (deleteAddress.fulfilled.match(result)) {
      if (selectedId === deleteTarget.id) setSelectedId(null);
      if (editingId === deleteTarget.id) closeForm();
    }
    setDeleteTarget(null);
  };

  return {
    addresses,
    loading,
    saving,
    error,
    form,
    editing: Boolean(editingId),
    showForm,
    activeId,
    mapQuery,
    deleteTarget,
    select,
    openAdd,
    openEdit,
    closeForm,
    setField,
    submitForm,
    continueWithSelected,
    requestDelete: setDeleteTarget,
    cancelDelete: () => setDeleteTarget(null),
    confirmDelete,
  };
}
