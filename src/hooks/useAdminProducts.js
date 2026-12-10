import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { bulkUpdateProducts, createProductAdmin, deleteProductAdmin, fetchProducts, updateProductAdmin } from '../store/productsSlice';

// The catalogue for the admin products page (reloaded each time it opens), with save and delete
export default function useAdminProducts() {
  const dispatch = useDispatch();
  const { items: products, loading, loaded, saving, saveError } = useSelector((state) => state.products);

  useEffect(() => {
    dispatch(fetchProducts());
  }, [dispatch]);

  // Adds the product when id is null, otherwise updates it. Resolves true if the save worked.
  const saveProduct = async (id, values) => {
    const action = await dispatch(id ? updateProductAdmin({ id, ...values }) : createProductAdmin(values));
    return action.meta.requestStatus === 'fulfilled';
  };

  const deleteProduct = (id) => dispatch(deleteProductAdmin(id));

  // Resolves to '' when it worked, otherwise the error message
  const bulkUpdate = async (change) => {
    const action = await dispatch(bulkUpdateProducts(change));
    return bulkUpdateProducts.fulfilled.match(action) ? '' : action.payload || 'Could not update the products';
  };

  return { products, loading, loaded, saving, saveError, saveProduct, deleteProduct, bulkUpdate };
}
