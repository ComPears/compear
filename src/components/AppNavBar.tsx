import React, { useState } from 'react';
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Badge,
  MenuItem,
  Select,
  FormControl,
  SelectChangeEvent,
  Tooltip,
  Box,
  Menu,
} from '@mui/material';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import PlaceIcon from '@mui/icons-material/Place';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import TranslateIcon from '@mui/icons-material/Translate';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import MenuIcon from '@mui/icons-material/Menu';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import { DepartmentNav } from './ShoppingEntry';
import { useTheme, useMediaQuery } from '@mui/material';
import { useCountry, CountryCode, countries } from '../context/CountryContext';
import { useLanguage, LanguageCode } from '../context/LanguageContext';
import { useBasketStore } from '../store/basketStore';
import SuggestionDialog from './SuggestionDialog';

interface AppNavBarProps {
  onHomeReset?: () => void;
}

export const AppNavBar: React.FC<AppNavBarProps> = ({
  onHomeReset,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { country, setCountry } = useCountry();
  const { language, setLanguage, t } = useLanguage();
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('sm'));
  const isMobile = useMediaQuery(theme.breakpoints.down('lg'));
  const basketCount = useBasketStore((s) => s.items.length);
  const [suggestionDialogOpen, setSuggestionDialogOpen] = useState(false);
  const [mobileMenuAnchor, setMobileMenuAnchor] = useState<null | HTMLElement>(null);

  const base = `/${country.code}`;
  const isHome = location.pathname === base || location.pathname === `${base}/`;
  const isSearch = location.pathname === `${base}/search`;

  const handleLogoClick = (event: React.MouseEvent) => {
    if (isHome && onHomeReset) {
      event.preventDefault();
      onHomeReset();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCountryChange = (event: SelectChangeEvent<string>) => {
    const newCode = event.target.value as CountryCode;
    setCountry(newCode);
    const rest = location.pathname.replace(/^\/[a-z]{2}/, '') || '';
    navigate(`/${newCode}${rest}`);
    setMobileMenuAnchor(null);
  };

  const handleLanguageChange = () => {
    const newLanguage: LanguageCode = language === 'en' ? (country.code as LanguageCode) : 'en';
    if (['en', 'nl', 'de'].includes(newLanguage)) {
      setLanguage(newLanguage);
    }
    setMobileMenuAnchor(null);
  };

  const handleSearchNav = () => {
    if (isSearch) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate(`${base}/search`);
  };

  const navTextButtons = (
    <>
      <Button
        component={RouterLink}
        to={`${base}/search`}
        color="inherit"
        startIcon={<SearchIcon />}
        onClick={isSearch ? (event) => { event.preventDefault(); handleSearchNav(); } : undefined}
        aria-current={isSearch ? 'page' : undefined}
        sx={{
          minWidth: 'auto',
          ...(isSearch ? { bgcolor: 'rgba(255,255,255,0.12)' } : {}),
        }}
      >
        {t('nav.search')}
      </Button>
      <Button
        component={RouterLink}
        to={`${base}/deals`}
        color="inherit"
        startIcon={<LocalOfferOutlinedIcon />}
        sx={{ minWidth: 'auto' }}
      >
        {t('explore.deals')}
      </Button>
      <Button component={RouterLink} to={`${base}/brief`} color="inherit" sx={{ minWidth: 'auto' }}>{t('brief.nav')}</Button>
      <Button component={RouterLink} to={`${base}/guides`} color="inherit" sx={{ minWidth: 'auto' }}>{t('guides.nav')}</Button>
      <Button component={RouterLink} to={`${base}/journal`} color="inherit" sx={{ minWidth: 'auto' }}>{t('explore.journal')}</Button>
    </>
  );

  return (
    <>
      <AppBar component="nav" aria-label={t('app.title')} position="static" elevation={0} sx={{ mb: { xs: 2, sm: 3 }, bgcolor: 'primary.main' }}>
        <Toolbar
          sx={{
            px: { xs: 1, sm: 3 },
            py: { xs: 0.75, sm: 1 },
            minHeight: { xs: 56, sm: 64 },
            gap: { xs: 0.5, sm: 1 },
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              maxWidth: 1200,
              mx: 'auto',
              minWidth: 0,
            }}
          >
            <Typography
              variant="h6"
              component={RouterLink}
              to={base}
              onClick={handleLogoClick}
              aria-label={t('nav.home')}
              sx={{
                flexShrink: 0,
                fontFamily: '"Fraunces", Georgia, serif',
                fontSize: { xs: '1.15rem', sm: '1.45rem' },
                fontWeight: 700,
                letterSpacing: '-0.03em',
                color: 'inherit',
                textDecoration: 'none',
                cursor: 'pointer',
                p: 0,
                minHeight: 44,
                mr: { xs: 0.5, sm: 1 },
                '&:hover': { opacity: 0.92 },
                '&:focus-visible': { outline: '2px solid currentColor', outlineOffset: 3 },
              }}
            >
              {t('app.title')}
            </Typography>

            {country.available && !isMobile && (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flex: 1,
                  minWidth: 0,
                  gap: 0.5,
                }}
              >
                {navTextButtons}
              </Box>
            )}

            <Box display="flex" alignItems="center" sx={{ gap: { xs: 0.25, sm: 1 }, flexShrink: 0 }}>
              {country.available && !compact && isMobile && (
                <Tooltip title={t('nav.search')}>
                  <IconButton
                    component={RouterLink}
                    to={`${base}/search`}
                    color="inherit"
                    onClick={isSearch ? (event) => { event.preventDefault(); handleSearchNav(); } : undefined}
                    aria-label={t('nav.search')}
                    aria-current={isSearch ? 'page' : undefined}
                    size="small"
                    sx={{ minWidth: 44, minHeight: 44, ...(isSearch ? { bgcolor: 'rgba(255,255,255,0.12)' } : {}) }}
                  >
                    <SearchIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}

              {country.available && !compact && <IconButton component={RouterLink} to={`${base}/space`} aria-label={t('explore.space')} color="inherit" sx={{ minWidth: 44, minHeight: 44 }}><PersonOutlineIcon /></IconButton>}
              {country.available && !compact && (
                <IconButton
                  component={RouterLink}
                  to={`${base}/basket`}
                  color="inherit"
                  aria-label={t('nav.openBasket')}
                  size={isMobile ? 'small' : 'medium'}
                  sx={{ minWidth: 44, minHeight: 44 }}
                >
                  <Badge badgeContent={basketCount > 0 ? basketCount : undefined} color="secondary">
                    <ShoppingCartIcon fontSize={isMobile ? 'small' : 'medium'} />
                  </Badge>
                </IconButton>
              )}

              <IconButton
                color="inherit"
                onClick={(e) => setMobileMenuAnchor(e.currentTarget)}
                aria-label={t('nav.menu')}
                aria-haspopup="menu"
                aria-controls={mobileMenuAnchor ? 'app-navigation-menu' : undefined}
                aria-expanded={Boolean(mobileMenuAnchor)}
                size={isMobile ? 'small' : 'medium'}
                sx={{ minWidth: 44, minHeight: 44 }}
              >
                {isMobile ? <MenuIcon fontSize="small" /> : <MoreVertIcon />}
              </IconButton>
            </Box>
          </Box>
        </Toolbar>
        {country.available && !compact && <DepartmentNav />}
      </AppBar>
      {country.available && compact && (
        <Box component="nav" aria-label={t('nav.menu')} sx={{
          position: 'fixed', insetInline: 0, bottom: 0, pb: 'env(safe-area-inset-bottom)',
          bgcolor: 'background.paper', color: 'text.secondary', zIndex: theme.zIndex.appBar,
          borderTop: '1px solid', borderColor: 'divider', display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))',
          boxShadow: '0 -4px 18px rgba(23,51,43,.06)',
        }}>
          {[
            { to: base, label: t('shop.home'), icon: <HomeOutlinedIcon /> },
            { to: base + '/search', label: t('nav.search'), icon: <SearchIcon /> },
            { to: base + '/deals', label: t('explore.deals'), icon: <LocalOfferOutlinedIcon /> },
            { to: base + '/basket', label: t('shop.basket'), icon: <Badge badgeContent={basketCount} color="secondary"><ShoppingCartIcon /></Badge> },
          ].map(({ to, label, icon }) => {
            const selected = location.pathname.replace(/\/$/, '') === to;
            return <Button key={to} component={RouterLink} to={to} aria-current={selected ? 'page' : undefined}
              onClick={to === base && isHome ? handleLogoClick : undefined}
              sx={{ minWidth: 0, minHeight: 62, flexDirection: 'column', gap: 0.25, px: 0.25, py: 0.75,
                fontSize: '0.73rem', color: selected ? 'primary.dark' : 'text.secondary', borderRadius: 0,
                fontWeight: selected ? 800 : 500, bgcolor: selected ? 'rgba(11,110,79,.08)' : 'transparent' }}>
              {icon}{label}
            </Button>;
          })}
        </Box>
      )}

      <Menu
        id="app-navigation-menu"
        anchorEl={mobileMenuAnchor}
        open={Boolean(mobileMenuAnchor)}
        onClose={() => setMobileMenuAnchor(null)}
      >
        {country.available && (
          <Box>
            {compact && <MenuItem onClick={() => { setMobileMenuAnchor(null); navigate(base + '/space'); }}>{t('explore.space')}</MenuItem>}
            <MenuItem onClick={() => { setMobileMenuAnchor(null); navigate(`${base}/brief`); }}>{t('brief.nav')}</MenuItem>
            <MenuItem onClick={() => { setMobileMenuAnchor(null); navigate(`${base}/guides`); }}>{t('guides.nav')}</MenuItem>
            <MenuItem onClick={() => { setMobileMenuAnchor(null); navigate(`${base}/deals`); }}>{t('explore.deals')}</MenuItem>
            <MenuItem onClick={() => { setMobileMenuAnchor(null); navigate(`${base}/journal`); }}>{t('explore.journal')}</MenuItem>
            <MenuItem
              onClick={() => {
                setMobileMenuAnchor(null);
                navigate(`${base}/stores`);
              }}
            >
              <PlaceIcon fontSize="small" sx={{ mr: 1 }} />
              {t('nav.stores')}
            </MenuItem>
            <MenuItem
              onClick={() => {
                setMobileMenuAnchor(null);
                navigate(`${base}/receipts`);
              }}
            >
              <ReceiptLongIcon fontSize="small" sx={{ mr: 1 }} />
              {t('nav.receipts')}
            </MenuItem>
            <MenuItem
              onClick={() => {
                setMobileMenuAnchor(null);
                navigate(`${base}/how-it-works`);
              }}
            >
              <InfoOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
              {t('nav.howItWorks')}
            </MenuItem>
          </Box>
        )}
        {country.available && <MenuItem onClick={() => { setMobileMenuAnchor(null); navigate(`${base}/alerts`); }}>{t('alerts.nav')}</MenuItem>}
        <Box sx={{ px: 2, py: 1, minWidth: 200 }}>
          <FormControl fullWidth size="small">
            <Select
              value={country.code}
              onChange={handleCountryChange}
              inputProps={{ 'aria-label': t('nav.country') }}
            >
              {countries.map((option) => (
                <MenuItem key={option.code} value={option.code}>
                  {option.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
        <MenuItem onClick={handleLanguageChange}>
          <TranslateIcon fontSize="small" sx={{ mr: 1 }} />
          {language === 'en' ? t('nav.switchToLocal') : t('nav.switchToEnglish')}
        </MenuItem>
        <MenuItem
          onClick={() => {
            setMobileMenuAnchor(null);
            setSuggestionDialogOpen(true);
          }}
        >
          <LightbulbIcon fontSize="small" sx={{ mr: 1 }} />
          {t('nav.suggestion')}
        </MenuItem>
      </Menu>

      <SuggestionDialog open={suggestionDialogOpen} onClose={() => setSuggestionDialogOpen(false)} />
    </>
  );
};

export default AppNavBar;
