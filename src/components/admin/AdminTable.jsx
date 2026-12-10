import { Table } from 'react-bootstrap';

// Card holding an admin table. While loading, or when there is nothing to list, a single message
// row spanning every column replaces the rows.
export default function AdminTable({ columns, loading, empty, emptyText, children }) {
  let body = children;
  if (loading) body = <MessageRow colSpan={columns.length}>Loading...</MessageRow>;
  else if (empty) body = <MessageRow colSpan={columns.length}>{emptyText}</MessageRow>;

  return (
    <div className="order-card p-0 admin-table-card">
      <Table className="admin-table mb-0" responsive>
        <thead>
          <tr>
            {/* A column can be a label or an element (e.g. a select-all box) */}
            {columns.map((label, i) => <th key={typeof label === 'string' ? label : `col-${i}`}>{label}</th>)}
          </tr>
        </thead>
        <tbody>{body}</tbody>
      </Table>
    </div>
  );
}

function MessageRow({ colSpan, children }) {
  return (
    <tr>
      <td colSpan={colSpan} className="text-center py-4 fw-bold">{children}</td>
    </tr>
  );
}
