const PROVINCE_KEYWORDS = {
  jakarta: ['jakarta', 'dki', 'scbd', 'senayan', 'thamrin', 'kuningan', 'sudirman'],
  'jawa barat': ['jawa barat', 'jabar', 'bandung', 'bekasi', 'bogor', 'depok', 'cimahi', 'cikarang', 'karawang'],
  'jawa tengah': ['jawa tengah', 'jateng', 'semarang', 'solo', 'surakarta', 'yogyakarta', 'jogja'],
  'jawa timur': ['jawa timur', 'jatim', 'surabaya', 'malang', 'sidoarjo', 'gresik'],
  'sulawesi selatan': ['sulawesi selatan', 'sulsel', 'makassar', 'gowa', 'maros'],
  bali: ['bali', 'denpasar', 'badung', 'kuta', 'ubud'],
};

export function matchesProvinceOrCity(jobLocation = '', filterProvince = '') {
  if (!filterProvince || typeof filterProvince !== 'string') return true;
  if (!jobLocation || typeof jobLocation !== 'string') return false;

  const loc = jobLocation.toLowerCase().trim();
  const prov = filterProvince.toLowerCase().trim();
  if (!prov) return true;
  if (!loc) return false;

  if (prov === 'remote') {
    return loc.includes('remote') || loc.includes('jarak jauh') || loc.includes('wfa');
  }

  if (prov === 'hybrid') {
    return loc.includes('hybrid');
  }

  const keywords = PROVINCE_KEYWORDS[prov] || [prov];
  return keywords.some((kw) => loc.includes(kw));
}

export function filterJobs(jobs = [], filters = {}) {
  if (!Array.isArray(jobs)) return [];

  const {
    search = '',
    category = '',
    location = '',
    type = '',
    onlyOpen = false,
  } = filters || {};

  const cleanSearch = String(search || '').toLowerCase().trim();
  const cleanCategory = String(category || '').trim();
  const cleanCategoryLower = cleanCategory.toLowerCase();
  const cleanType = String(type || '').trim();

  return jobs.filter((job) => {
    if (!job || typeof job !== 'object') return false;
    if (onlyOpen && job.isClosed) return false;

    if (cleanSearch) {
      const title = String(job.title || '').toLowerCase();
      const company = String(job.company || '').toLowerCase();
      if (!title.includes(cleanSearch) && !company.includes(cleanSearch)) {
        return false;
      }
    }

    if (cleanCategory && cleanCategory !== 'Semua') {
      const keyMatch = job.categoryKey === cleanCategory || job.category === cleanCategory;
      const labelMatch = String(job.categoryLabel || job.category || '')
        .toLowerCase()
        .includes(cleanCategoryLower);
      if (!keyMatch && !labelMatch) return false;
    }

    if (location && !matchesProvinceOrCity(job.location, location)) {
      return false;
    }

    if (cleanType && job.type !== cleanType) {
      return false;
    }

    return true;
  });
}
