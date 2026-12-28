import { createTheme, alpha } from '@mui/material/styles';

export const gold = '#C8A24A';
export const goldLight = '#E6CD8A';
export const ink = '#070707';
export const coal = '#0D0D0D';
export const graphite = '#151515';
export const cream = '#F3EEE2';
export const muted = '#B5AFA4';

const theme = createTheme({
  palette: {
    mode: 'dark',
    gold, cream, goldLight, graphite, coal, ink, muted,
    primary: { main: gold, light: goldLight, dark: '#9C7C2E', contrastText: '#080808' },
    secondary: { main: cream, contrastText: '#080808' },
    background: { default: ink, paper: coal },
    text: { primary: cream, secondary: muted },
    divider: 'rgba(200,162,74,0.18)',
    success: { main: '#7FB77E' },
    warning: { main: '#E0A458' },
    error: { main: '#D96C6C' },
  },
  typography: {
    fontFamily: 'Inter, system-ui, sans-serif',
    h1: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 600, letterSpacing: '-0.02em' },
    h2: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 600, letterSpacing: '-0.01em' },
    h3: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 600 },
    h4: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 600 },
    h5: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 600 },
    h6: { fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.02em' },
    overline: { letterSpacing: '0.28em', fontWeight: 600, fontSize: 11 },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: ink, color: cream },
      },
    },
    MuiButtonBase: { styleOverrides: { root: { '&.Mui-focusVisible': { outline: '2px solid #E6CD8A', outlineOffset: 3 } } } },
    MuiStack: { defaultProps: { useFlexGap: true } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 6, paddingInline: 20, paddingBlock: 10, lineHeight: 1.5, minHeight: 42, textAlign: 'center' },
        sizeSmall: { paddingInline: 13, paddingBlock: 7, minHeight: 36 },
        sizeLarge: { minHeight: 48 }, 
        containedPrimary: {
          background: `linear-gradient(120deg, ${gold} 0%, ${goldLight} 100%)`,
          color: '#080808',
          '&.Mui-disabled': { background: '#272521', color: '#a49e92' },
          '&:hover': { background: `linear-gradient(120deg, ${goldLight} 0%, ${gold} 100%)` },
        },
        outlinedPrimary: { borderColor: alpha(gold, 0.55) },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid rgba(200,162,74,0.14)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: { background: graphite, border: '1px solid rgba(200,162,74,0.12)', borderRadius: 12 },
      },
    },
    MuiTextField: { defaultProps: { variant: 'outlined', size: 'small' } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: 'rgba(255,255,255,0.025)', borderRadius: 7, '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: goldLight } },
        notchedOutline: { borderColor: 'rgba(200,162,74,0.36)' },
      },
    },
    MuiTableContainer: { styleOverrides: { root: { maxWidth: '100%', overflowX: 'auto' } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 4 } } },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: '1px solid rgba(200,162,74,0.1)' },
        head: { color: muted, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.12em' },
      },
    },
    MuiTooltip: { defaultProps: { arrow: true } },
    MuiDialog: {
      styleOverrides: { paper: { background: coal, backgroundImage: 'none' } },
    },
  },
});

export default theme;
