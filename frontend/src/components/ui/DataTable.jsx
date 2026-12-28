import {
  Box, CircularProgress, Pagination, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography,
} from '@mui/material';
import { EmptyState } from './Common';

/**
 * Generic data table used across the customer and admin workspaces.
 */
export default function DataTable({
  columns = [],
  rows = [],
  loading = false,
  emptyTitle = 'Nothing here yet',
  emptyText,
  emptyAction,
  page = 1,
  pages = 1,
  total,
  onPageChange,
  onRowClick,
  dense = false,
  minWidth = 720,
  rowKey,
}) {
  return (
    <Box>
      <TableContainer
        sx={{
          border: '1px solid rgba(200,162,74,0.14)',
          borderRadius: '12px',
          background: '#0e0e0e',
          overflowX: 'auto',
        }}
      >
        <Table size={dense ? 'small' : 'medium'} sx={{ minWidth }}>
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableCell key={col.key || col.label} align={col.align || 'left'} sx={{ whiteSpace: 'nowrap', width: col.width }}>
                  {col.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ py: 7, textAlign: 'center' }}>
                  <CircularProgress size={26} thickness={2.5} sx={{ color: 'gold' }} />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ py: 0, borderBottom: 0 }}>
                  <EmptyState title={emptyTitle} text={emptyText} action={emptyAction} />
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, index) => (
                <TableRow
                  key={rowKey ? rowKey(row) : (row.id || row.reference || row.key || index)}
                  hover={Boolean(onRowClick)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  sx={{
                    cursor: onRowClick ? 'pointer' : 'default',
                    '&:last-child td': { borderBottom: 0 },
                    '&:hover': { background: 'rgba(200,162,74,0.045)' },
                  }}
                >
                  {columns.map((col) => (
                    <TableCell key={col.key || col.label} align={col.align || 'left'} sx={col.sx}>
                      {col.render ? col.render(row, index) : (row[col.key] ?? '—')}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {!loading && rows.length > 0 && pages > 1 && (
        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" spacing={2} sx={{ mt: 2.4 }}>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
            {total ? `${total.toLocaleString()} records` : `${rows.length} records`} · page {page} of {pages}
          </Typography>
          <Pagination
            count={pages}
            page={page}
            onChange={(_, value) => onPageChange?.(value)}
            color="primary"
            shape="rounded"
            size="small"
          />
        </Stack>
      )}
    </Box>
  );
}
