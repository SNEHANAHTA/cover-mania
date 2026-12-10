import { Alert, Button, Col, Row } from 'react-bootstrap';
import { Plus } from 'lucide-react';
import AddressMap from '../components/AddressMap';
import AddressCard from '../components/checkout/AddressCard';
import AddressForm from '../components/checkout/AddressForm';
import CheckoutLayout from '../components/checkout/CheckoutLayout';
import DeleteAddressModal from '../components/checkout/DeleteAddressModal';
import { useCheckoutAddress } from '../hooks/useCheckoutAddress';
import './Checkout.css';

const CheckoutAddress = () => {
  const {
    addresses, loading, saving, error, form, editing, showForm, activeId, mapQuery, deleteTarget,
    select, openAdd, openEdit, closeForm, setField, submitForm, continueWithSelected,
    requestDelete, cancelDelete, confirmDelete,
  } = useCheckoutAddress();

  const hasAddresses = addresses.length > 0;
  // On the list view, "Continue" sits under the list on desktop and under the map on phones
  const showContinue = !showForm && hasAddresses;
  const continueButton = (
    <Button className="btn-primary-custom" size="lg" onClick={continueWithSelected} disabled={!activeId}>
      Continue to Payment
    </Button>
  );

  return (
    <CheckoutLayout step="address" title="Shipping Details">
      <Row className="gy-4">
        <Col lg={6}>
          {error && <Alert variant="danger" className="fw-bold">{error}</Alert>}

          {!loading && hasAddresses && (
            <div className="d-flex flex-column gap-3 mb-4">
              {addresses.map((address) => (
                <AddressCard
                  key={address.id}
                  address={address}
                  selected={activeId === address.id && !showForm}
                  onSelect={() => select(address.id)}
                  onEdit={openEdit}
                  onDelete={requestDelete}
                />
              ))}

              {!showForm && (
                <Button variant="outline-dark" className="d-inline-flex align-items-center gap-2 align-self-start" onClick={openAdd}>
                  <Plus size={16} /> Add a New Address
                </Button>
              )}
            </div>
          )}

          {showForm && (
            <AddressForm
              form={form}
              editing={editing}
              saving={saving}
              onChange={setField}
              onSubmit={submitForm}
              onCancel={hasAddresses ? closeForm : undefined}
            />
          )}

          {showContinue && <div className="d-none d-lg-grid mt-2">{continueButton}</div>}
        </Col>

        <Col lg={6}>
          <AddressMap query={mapQuery} />
        </Col>

        {showContinue && (
          <Col xs={12} className="d-lg-none">
            <div className="d-grid">{continueButton}</div>
          </Col>
        )}
      </Row>

      <DeleteAddressModal address={deleteTarget} onCancel={cancelDelete} onConfirm={confirmDelete} />
    </CheckoutLayout>
  );
};

export default CheckoutAddress;
