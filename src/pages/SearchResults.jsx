import React, { useMemo } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Container, Row, Col } from 'react-bootstrap';
import ProductCard from '../components/ProductCard';
import { useCategories } from '../hooks/useStoreOptions';

// Every word of the query has to appear in the product title, its tags or collections, or its categories' names
const matchesQuery = (product, words, categoryNames) => {
  const haystack = [
    product.title,
    ...(product.tags || []),
    ...(product.categoryIds || []).map((id) => categoryNames.get(id)),
  ].join(' ').toLowerCase();
  return words.every((word) => haystack.includes(word));
};

const SearchResults = () => {
  const query = new URLSearchParams(useLocation().search).get('s') || '';
  const { items: products, loaded } = useSelector((state) => state.products);
  const categories = useCategories();

  const filteredProducts = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
    return products.filter((product) => matchesQuery(product, words, categoryNames));
  }, [products, categories, query]);

  if (!loaded) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border" role="status"><span className="visually-hidden">Searching...</span></div>
      </div>
    );
  }

  return (
    <div style={{minHeight: '60vh'}}>
      <Container className="py-4 py-md-5">
        <div className="mb-4 mb-md-5" data-reveal>
          <h1 className="page-title fw-bold mb-2">Search Results</h1>
          <p className="fw-bold text-secondary">
            {filteredProducts.length > 0
              ? `Found ${filteredProducts.length} results for "${query}"`
              : `No results found for "${query}"`}
          </p>
        </div>

        {filteredProducts.length > 0 ? (
          <Row className="product-grid" data-reveal-stagger>
            {filteredProducts.map((product) => (
              <Col xs={6} md={4} lg={3} key={product.id}>
                <ProductCard product={product} />
              </Col>
            ))}
          </Row>
        ) : (
          <div className="text-center py-5" data-reveal data-reveal-delay="120">
            <h3 className="fw-bold mb-4">Nothing Matches Your Search</h3>
            <p className="mb-4 fw-medium text-secondary">Try another keyword or browse our collections!</p>
            <Link to="/shop" className="btn-primary-custom text-decoration-none px-5">
              Go To Shop
            </Link>
          </div>
        )}
      </Container>
    </div>
  );
};

export default SearchResults;
