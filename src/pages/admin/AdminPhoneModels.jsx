import { useCallback, useState } from 'react';
import { Alert, Button, Col, Row } from 'react-bootstrap';
import BrandModelsTable from '../../components/admin/BrandModelsTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import PhoneModelForm from '../../components/admin/PhoneModelForm';
import useAdminOptions from '../../hooks/useAdminOptions';
import { usePhones } from '../../hooks/useStoreOptions';
import {
  addPhoneModel, deletePhoneBrand, deletePhoneModel, renamePhoneBrand, reorderPhoneModels, updatePhoneModel,
} from '../../store/optionsSlice';
import { coverTypes } from '../../utils/mockData';
import { pluralize } from '../../utils/format';

// The phones shoppers can pick on a product page, grouped by brand, and the cover types each can be made in
const AdminPhoneModels = () => {
  const phones = usePhones();
  const totalModels = phones.brands.reduce((n, b) => n + phones.byBrand[b].length, 0);
  const { ready, loadError, retry, error, clearError, busy, run } = useAdminOptions();
  // What the delete modal asks about: { model } or { brand, count }. Kept while the modal fades out.
  const [confirm, setConfirm] = useState({ show: false });
  const [deleting, setDeleting] = useState(false);

  const addModel = useCallback((model) => run(addPhoneModel(model)), [run]);

  const toggleType = useCallback((model, type) => {
    const types = model.coverTypes.includes(type)
      ? model.coverTypes.filter((t) => t !== type)
      : coverTypes.filter((t) => t === type || model.coverTypes.includes(t));
    run(updatePhoneModel({ id: model.id, coverTypes: types }), model.id);
  }, [run]);

  const renameModel = useCallback(async (model, name) => Boolean(await run(updatePhoneModel({ id: model.id, name }), model.id)), [run]);
  const setAvailable = useCallback((model, available) => run(updatePhoneModel({ id: model.id, available }), model.id), [run]);
  const renameBrand = useCallback(async (brand, name) => Boolean(await run(renamePhoneBrand({ brand, name }))), [run]);

  // The list's order is one sequence of every model id, brand after brand
  const saveOrder = useCallback((brands, byBrand) => run(reorderPhoneModels(brands.flatMap((b) => byBrand[b].map((m) => m.id)))), [run]);
  const moveModel = useCallback((model, by) => {
    const list = [...phones.byBrand[model.brand]];
    const i = list.findIndex((m) => m.id === model.id);
    [list[i], list[i + by]] = [list[i + by], list[i]];
    saveOrder(phones.brands, { ...phones.byBrand, [model.brand]: list });
  }, [phones, saveOrder]);
  const moveBrand = useCallback((brand, by) => {
    const brands = [...phones.brands];
    const i = brands.indexOf(brand);
    [brands[i], brands[i + by]] = [brands[i + by], brands[i]];
    saveOrder(brands, phones.byBrand);
  }, [phones, saveOrder]);

  const askDeleteModel = useCallback((model) => setConfirm({ show: true, model }), []);
  const askDeleteBrand = useCallback((brand, count) => setConfirm({ show: true, brand, count }), []);
  const closeConfirm = () => setConfirm((c) => ({ ...c, show: false }));

  const confirmDelete = async () => {
    setDeleting(true);
    await run(confirm.model ? deletePhoneModel(confirm.model.id) : deletePhoneBrand(confirm.brand));
    setDeleting(false);
    closeConfirm();
  };

  let content;
  if (!ready) {
    content = loadError ? (
      <Alert variant="danger" className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <span className="fw-bold">{loadError}</span>
        <Button size="sm" variant="ink-outline" onClick={retry}>Try again</Button>
      </Alert>
    ) : (
      <p className="fw-bold">Loading phone models...</p>
    );
  } else {
    content = (
      <>
        <PhoneModelForm brands={phones.brands} onAdd={addModel} />
        {phones.brands.length === 0 ? (
          <p className="fw-bold">No phone models yet. Add the first one above.</p>
        ) : (
          <Row xs={1} xxl={2} className="g-4">
            {phones.brands.map((brand, i) => (
              <Col key={brand}>
                <BrandModelsTable
                  brand={brand}
                  models={phones.byBrand[brand]}
                  busyIds={busy}
                  firstBrand={i === 0}
                  lastBrand={i === phones.brands.length - 1}
                  onToggle={toggleType}
                  onRename={renameModel}
                  onAvailable={setAvailable}
                  onMove={moveModel}
                  onDeleteModel={askDeleteModel}
                  onRenameBrand={renameBrand}
                  onMoveBrand={moveBrand}
                  onDeleteBrand={askDeleteBrand}
                />
              </Col>
            ))}
          </Row>
        )}
      </>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-baseline flex-wrap gap-2 mb-2">
        <h1 className="section-title-sm fw-bold mb-0">Phone Models</h1>
        {ready && (
          <span className="text-secondary fw-bold small">
            {pluralize(totalModels, 'model')}{totalModels > phones.count ? ` (${totalModels - phones.count} paused)` : ''} · {pluralize(phones.brands.length, 'brand')}
          </span>
        )}
      </div>
      <p className="text-secondary mb-4">
        Shoppers choose from these phones on every product page, in this order. Switch off a cover type when it can't be made
        for that phone, and it can't be picked for it. Each model needs at least one cover type. Switch off
        “On sale” to pause a phone for a while: it stays here but shoppers can't pick it.
      </p>

      {error && <Alert variant="danger" dismissible onClose={clearError} className="fw-bold">{error}</Alert>}
      {content}

      <ConfirmDeleteModal
        show={confirm.show}
        title={confirm.model ? 'Delete phone model' : 'Delete brand'}
        busy={deleting}
        onCancel={closeConfirm}
        onConfirm={confirmDelete}
      >
        {confirm.model ? (
          <>Remove the <strong>{confirm.model.brand} {confirm.model.name}</strong> from the phone list?</>
        ) : (
          <>Remove <strong>{confirm.brand}</strong> and its {pluralize(confirm.count || 0, 'model')} from the phone list?</>
        )}{' '}
        Shoppers won't be able to pick {confirm.model || confirm.count === 1 ? 'it' : 'them'} any more. Orders already placed aren't affected.
      </ConfirmDeleteModal>
    </div>
  );
};

export default AdminPhoneModels;
