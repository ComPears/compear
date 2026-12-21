import { useCallback, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Card, CardActionArea, Chip, Skeleton, Stack, Tab, Tabs, Typography } from '@mui/material';
import LocalCafeOutlinedIcon from '@mui/icons-material/LocalCafeOutlined';
import LocalDrinkOutlinedIcon from '@mui/icons-material/LocalDrinkOutlined';
import RiceBowlOutlinedIcon from '@mui/icons-material/RiceBowlOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import SpaOutlinedIcon from '@mui/icons-material/SpaOutlined';
import ArrowOutwardIcon from '@mui/icons-material/ArrowOutward';
import { fetchGuides } from '../api/shopping';
import guideTopics from '../config/shopping-guides.json';
import { useGuideData } from '../hooks/useGuideData';
import { guideCount } from '../translations/shopping';
import { useCountry } from '../context/CountryContext';
import { useLanguage } from '../context/LanguageContext';
import { formatMoney } from '../utils/formatMoney';

const topicIcons: Record<string, typeof LocalCafeOutlinedIcon> = {
  milk: LocalDrinkOutlinedIcon, coffee: LocalCafeOutlinedIcon, oats: RiceBowlOutlinedIcon, rice: RiceBowlOutlinedIcon,
};

export function GuideShelf({ full = false, sections = ['breakfast', 'pantry', 'household', 'family'] }: { full?: boolean; sections?: string[] }) {
  const { country } = useCountry(), { t } = useLanguage();
  const load = useCallback((signal: AbortSignal) => fetchGuides(country.code, signal), [country.code]);
  const { data: guides, loading, failed, retry } = useGuideData(load);
  const [section, setSection] = useState(sections[0] ?? 'breakfast');
  const selectedSection = sections.includes(section) ? section : sections[0];
  const topics = guideTopics.filter(topic => topic.section === selectedSection);
  return <Box component="section" sx={{ my: 5 }} aria-label={t('guides.nav')}>
    <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} justifyContent="space-between" sx={{ mb: 2 }}>
      <Box><Typography component={full ? 'h1' : 'h2'} variant={full ? 'h2' : 'h4'} color="primary.dark" sx={{ fontSize: { xs: '2rem', md: full ? '3.3rem' : '2.5rem' } }}>{t('guides.title')}</Typography><Typography color="text.secondary" sx={{ mt: 1, maxWidth: 650 }}>{t('guides.subtitle')}</Typography></Box>
      {!full && <Button component={RouterLink} to={`/${country.code}/guides`} endIcon={<ArrowOutwardIcon />}>{t('guides.nav')}</Button>}
    </Stack>
    <Tabs value={selectedSection} onChange={(_, value) => setSection(value)} aria-label={t('guides.nav')}
      sx={{ mb: 3, '& .MuiTabs-list': { display: 'grid', gridTemplateColumns: {
        xs: `repeat(${Math.min(2, sections.length)}, minmax(0, 1fr))`,
        md: `repeat(${sections.length}, max-content)`,
      }, gap: { xs: 0.75, md: 0 } }, '& .MuiTabs-indicator': { display: { xs: 'none', md: 'block' } } }}>
      {sections.map(key => <Tab key={key} value={key} label={t(`guides.${key}`)} sx={theme => ({
        minWidth: 0, maxWidth: 'none', overflowWrap: 'anywhere',
        [theme.breakpoints.down('md')]: {
          p: 1, borderRadius: 1, textTransform: 'none', bgcolor: '#edf1e4', color: 'primary.dark',
          '&.Mui-selected': { bgcolor: 'primary.dark', color: 'white' },
        },
      })} />)}
    </Tabs>
    <Box aria-busy={loading} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,minmax(0,1fr))', md: 'repeat(3,minmax(0,1fr))' }, gap: { xs: 1.5, md: 2.5 } }}>
      {topics.map((topic, index) => {
        const guide = guides?.find(item => item.slug === topic.slug && item.section === selectedSection);
        const Icon = topicIcons[topic.slug] ?? (selectedSection === 'pantry' ? Inventory2OutlinedIcon : SpaOutlinedIcon);
        return <Card key={topic.slug} variant="outlined" sx={{ boxShadow: 'none', borderRadius: { xs: 1.5, md: 3 }, bgcolor: index % 2 ? '#f0f3e8' : '#fff' }}>
          <CardActionArea component={RouterLink} to={`/${country.code}/guides/${topic.slug}`}
            sx={{ p: { xs: 2, md: 3 }, height: '100%', display: 'flex', alignItems: { xs: 'center', sm: 'flex-start' }, flexDirection: { xs: 'row', sm: 'column' }, gap: 2 }}>
            <Box aria-hidden="true" sx={{ width: 56, height: 56, flexShrink: 0, borderRadius: '50% 50% 42% 42%', display: 'grid', placeItems: 'center', bgcolor: '#e1e9d6', color: 'primary.dark' }}>
              <Icon sx={{ fontSize: 30 }} />
            </Box>
            <Box sx={{ minWidth: 0, width: '100%' }}>
              <Typography component="h3" variant="h5" sx={{ fontSize: { xs: '1.2rem', md: '1.5rem' }, overflowWrap: 'anywhere', mb: 0.5 }}>{topic.titles[country.code]}</Typography>
              {loading ? <Skeleton width="70%" /> : guide && guide.offerCount > 0 ? <>
                {guide.lowPackPrice != null && <Typography fontWeight={750} color="primary.dark">{t('search.fromPrice').replace('{price}', formatMoney(guide.lowPackPrice, country.code))}</Typography>}
                <Stack direction="row" alignItems="center" gap={0.75} flexWrap="wrap" sx={{ mt: 1 }}>
                  <Chip size="small" variant="outlined" label={guideCount(t, 'offers', guide.offerCount)} sx={{ height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', lineHeight: 1.4, py: 0.4 } }} />
                  <Typography variant="caption" color="text.secondary">{guideCount(t, 'stores', guide.storeCount)}</Typography>
                </Stack>
              </> : <Typography variant="body2" color="primary.main" fontWeight={700}>{t('guides.open')} →</Typography>}
            </Box>
          </CardActionArea>
        </Card>;
      })}
    </Box>
    {failed && <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1} sx={{ mt: 1 }}>
      <Typography role="status" variant="body2" color="text.secondary">{t('guides.loadError')}</Typography>
      <Button onClick={retry}>{t('explore.retry')}</Button>
    </Stack>}
  </Box>;
}
