// ============================================
// CARRO CARDÁPIO — VITRINE DIGITAL DE VEÍCULOS
// 3 slides • 5 cliques na logo -> admin.html • até 5 fotos por carro
// ============================================

const MAX_SLIDES = 3;
const MAX_PHOTOS_PER_VEHICLE = 5;
const LOGO_ADMIN_CLICKS = 5;
const LOGO_CLICK_WINDOW_MS = 2500;

const $ = (sel) => document.querySelector(sel);

const fallbackData = {
  config: {
    storeSlug: 'carro_cardapio',
    storeName: 'Auto Vitrine Motors',
    storeTagline: 'Seminovos e Repasses Selecionados',
    description: 'Carros, SUVs, pick-ups e motos revisados com garantia de procedência.',
    logo: './images/logo.svg',
    address: 'Formosa - GO • Atendimento presencial e online',
    hours: 'Seg a Sáb • 08h às 18h',
    financingNote: 'Financiamento em até 60x',
    whatsapp: '5562999999999',
    whatsappDisplay: '(62) 99999-9999',
    instagram: 'https://instagram.com',
    primaryColor: '#1e3a8a',
    financingRateMonthly: 1.49,
    supabaseUrl: '',
    supabaseAnonKey: '',
  },
  heroSlides: [
    {
      id: 1,
      title: 'Estoque Selecionado com Procedência e Garantia',
      targetCategory: 'todos',
      desktopImage: './images/banner-01-web.webp',
      mobileImage: './images/banner-01-mobile.webp',
    },
    {
      id: 2,
      title: 'Financiamento Facilitado em até 60x',
      targetCategory: 'carro',
      desktopImage: './images/banner-02-web.webp',
      mobileImage: './images/banner-02-mobile.webp',
    },
    {
      id: 3,
      title: 'Mais de 150 Itens Revisados antes da entrega!',
      targetCategory: 'suv',
      desktopImage: './images/banner-03-web.webp',
      mobileImage: './images/banner-03-mobile.webp',
    },
  ],
  categories: [
    { id: 'carro', name: 'Carros', icon: '🚗' },
    { id: 'suv', name: 'SUVs', icon: '🚙' },
    { id: 'pickup', name: 'Pick-ups', icon: '🛻' },
    { id: 'moto', name: 'Motos', icon: '🏍️' },
    { id: 'utilitario', name: 'Utilitários', icon: '🚐' },
  ],
  vehicles: [],
};

let DATA = structuredClone(fallbackData);
let activeCategory = 'todos';
let heroIndex = 0;
let heroTimer = null;
let interestList = [];
let currentVehicle = null;
let currentGallery = [];
let currentPhotoIndex = 0;

function getStorageKey(suffix) {
  const slug = (DATA?.config?.storeSlug || 'carro_cardapio').trim();
  return `${slug}_${suffix}`;
}

function formatBRL(value) {
  const num = Number(value) || 0;
  if (!num) return 'Sob consulta';
  return num.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}

function resolveImg(src) {
  if (!src) return './images/logo.svg';
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:') || src.startsWith('./') || src.startsWith('/')) {
    return src;
  }
  return `./images/${src}`;
}

function getVehicleImages(vehicle) {
  if (!vehicle) return ['./images/logo.svg'];
  let list = [];
  if (Array.isArray(vehicle.images)) {
    list = vehicle.images;
  } else if (typeof vehicle.images === 'string') {
    try {
      const parsed = JSON.parse(vehicle.images);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [vehicle.images];
    }
  } else if (vehicle.image_url || vehicle.image) {
    list = [vehicle.image_url || vehicle.image];
  }
  const cleaned = list.filter(Boolean).slice(0, MAX_PHOTOS_PER_VEHICLE).map(resolveImg);
  return cleaned.length > 0 ? cleaned : ['./images/logo.svg'];
}

function showToast(msg) {
  const toast = $('#toast');
  const text = $('#toastMessage');
  if (!toast || !text) return;
  text.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

// === 5 CLIQUES NA LOGO -> PAINEL ADMIN ===
function setupSecretAdminTrigger() {
  const trigger = $('#brandLogoTrigger');
  if (!trigger) return;

  let clicks = 0;
  let resetTimer = null;

  trigger.addEventListener('click', () => {
    clicks += 1;
    clearTimeout(resetTimer);

    if (clicks >= LOGO_ADMIN_CLICKS) {
      clicks = 0;
      window.location.href = './admin.html';
      return;
    }

    resetTimer = setTimeout(() => {
      clicks = 0;
    }, LOGO_CLICK_WINDOW_MS);
  });
}

// === CARREGAMENTO DE DADOS (JSON + LOCALSTORAGE + SUPABASE OPCIONAL) ===
async function loadData() {
  try {
    const res = await fetch('./data/vehicles.json');
    if (res.ok) {
      const json = await res.json();
      DATA = {
        config: { ...fallbackData.config, ...(json.config || {}) },
        heroSlides: (json.heroSlides || fallbackData.heroSlides).slice(0, MAX_SLIDES),
        categories: json.categories || fallbackData.categories,
        vehicles: json.vehicles || [],
      };
    }
  } catch (err) {
    console.warn('Usando fallback local:', err);
  }

  // Sobrescreve com dados locais salvos pelo admin.html (se existirem)
  try {
    const localSettings = localStorage.getItem(getStorageKey('store_settings'));
    if (localSettings) {
      DATA.config = { ...DATA.config, ...JSON.parse(localSettings) };
    }
    const localLogo = localStorage.getItem(getStorageKey('store_logo'));
    if (localLogo) {
      DATA.config.logo = localLogo;
    }
    const localSlides = localStorage.getItem(getStorageKey('hero_slides'));
    if (localSlides) {
      const parsed = JSON.parse(localSlides);
      if (Array.isArray(parsed) && parsed.length > 0) {
        DATA.heroSlides = parsed.slice(0, MAX_SLIDES);
      }
    }
    const localCategories = localStorage.getItem(getStorageKey('categories'));
    if (localCategories) {
      const parsed = JSON.parse(localCategories);
      if (Array.isArray(parsed) && parsed.length > 0) {
        DATA.categories = parsed;
      }
    }
    const localVehicles = localStorage.getItem(getStorageKey('vehicles'));
    if (localVehicles) {
      const parsed = JSON.parse(localVehicles);
      if (Array.isArray(parsed)) {
        DATA.vehicles = parsed;
      }
    }
  } catch (err) {
    console.warn('Erro ao ler cache local:', err);
  }

  // Sincronização opcional direta com Supabase (sem precisar de Render)
  const sbUrl = localStorage.getItem(getStorageKey('sb_url')) || DATA.config.supabaseUrl;
  const sbKey = localStorage.getItem(getStorageKey('sb_key')) || DATA.config.supabaseAnonKey;

  if (sbUrl && sbKey && sbUrl.startsWith('http') && window.supabase?.createClient) {
    try {
      const client = window.supabase.createClient(sbUrl, sbKey);
      const [settingsRes, catRes, vehRes, slidesRes] = await Promise.all([
        client.from('store_settings').select('*').eq('id', 'main').maybeSingle(),
        client.from('categories').select('*').order('name', { ascending: true }),
        client.from('vehicles').select('*').order('created_at', { ascending: false }),
        client.from('hero_slides').select('*').order('sort_order', { ascending: true }).limit(MAX_SLIDES),
      ]);

      if (settingsRes.data) {
        const s = settingsRes.data;
        DATA.config = {
          ...DATA.config,
          storeName: s.store_name || DATA.config.storeName,
          storeTagline: s.store_tagline || DATA.config.storeTagline,
          logo: s.logo_url || DATA.config.logo,
          address: s.address || DATA.config.address,
          hours: s.hours || DATA.config.hours,
          whatsapp: s.whatsapp || DATA.config.whatsapp,
          whatsappDisplay: s.whatsapp_display || DATA.config.whatsappDisplay,
          instagram: s.instagram || DATA.config.instagram,
          primaryColor: s.primary_color || DATA.config.primaryColor,
        };
      }
      if (Array.isArray(catRes.data) && catRes.data.length > 0) {
        DATA.categories = catRes.data;
      }
      if (Array.isArray(vehRes.data)) {
        DATA.vehicles = vehRes.data;
      }
      if (Array.isArray(slidesRes.data) && slidesRes.data.length > 0) {
        DATA.heroSlides = slidesRes.data.slice(0, MAX_SLIDES).map((sl) => ({
          id: sl.id,
          title: sl.title,
          targetCategory: sl.target_category || 'todos',
          desktopImage: sl.desktop_image,
          mobileImage: sl.mobile_image || sl.desktop_image,
        }));
      }
    } catch (err) {
      console.warn('Falha ao buscar dados no Supabase (usando local):', err);
    }
  }
}

function applyBranding() {
  const cfg = DATA.config;
  if (cfg.primaryColor) {
    document.documentElement.style.setProperty('--primary', cfg.primaryColor);
  }
  document.title = `${cfg.storeName} | ${cfg.storeTagline || 'Catálogo de Veículos'}`;

  $('#headerTitle').textContent = cfg.storeName;
  $('#headerTagline').textContent = cfg.storeTagline || '';
  $('#footerTitle').textContent = cfg.storeName;
  $('#storeAddress').textContent = cfg.address || '';
  $('#footerAddress').textContent = cfg.address || '';
  $('#storeHours').textContent = cfg.hours || '';
  $('#storeFinancing').textContent = cfg.financingNote || 'Financiamento facilitado';

  const logoSrc = resolveImg(cfg.logo);
  $('#headerLogoImg').src = logoSrc;
  $('#footerLogoImg').src = logoSrc;

  const waClean = String(cfg.whatsapp || '').replace(/\D/g, '');
  $('#footerWhatsapp').href = waClean ? `https://wa.me/${waClean}` : '#';
  $('#footerWhatsapp').textContent = cfg.whatsappDisplay ? `WhatsApp ${cfg.whatsappDisplay}` : 'WhatsApp';
  $('#footerInstagram').href = cfg.instagram || '#';
  $('#footerInstagram').style.display = cfg.instagram && cfg.instagram !== '#' ? 'inline' : 'none';
}

// === HERO SLIDER (ATÉ 3 SLIDES) ===
function renderHeroSlider() {
  const slides = (DATA.heroSlides || []).slice(0, MAX_SLIDES);
  const track = $('#heroTrack');
  const dots = $('#heroDots');
  if (!track || !dots || slides.length === 0) return;

  track.innerHTML = slides
    .map(
      (slide, i) => `
      <div class="hero-slide" data-category="${slide.targetCategory || 'todos'}" data-index="${i}">
        <picture>
          ${slide.mobileImage ? `<source media="(max-width: 768px)" srcset="${resolveImg(slide.mobileImage)}" />` : ''}
          <img src="${resolveImg(slide.desktopImage || slide.mobileImage)}" alt="${slide.title || `Destaque ${i + 1}`}" />
        </picture>
      </div>
    `
    )
    .join('');

  dots.innerHTML = slides
    .map(
      (_, i) =>
        `<button type="button" class="hero-slider__dot ${i === 0 ? 'active' : ''}" data-slide="${i}" aria-label="Slide ${i + 1}"></button>`
    )
    .join('');

  track.querySelectorAll('.hero-slide').forEach((el) => {
    el.addEventListener('click', () => {
      const cat = el.dataset.category || 'todos';
      activeCategory = cat;
      renderCategories();
      renderVehicles();
      $('#categoriesNav')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  dots.querySelectorAll('.hero-slider__dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      goToHeroSlide(Number(dot.dataset.slide));
      restartHeroAutoplay();
    });
  });

  heroIndex = 0;
  updateHeroSlider();
  restartHeroAutoplay();
}

function updateHeroSlider() {
  const slides = (DATA.heroSlides || []).slice(0, MAX_SLIDES);
  if (slides.length === 0) return;
  heroIndex = ((heroIndex % slides.length) + slides.length) % slides.length;
  $('#heroTrack').style.transform = `translateX(-${heroIndex * 100}%)`;
  document.querySelectorAll('.hero-slider__dot').forEach((dot, i) => {
    dot.classList.toggle('active', i === heroIndex);
  });
}

function goToHeroSlide(index) {
  heroIndex = index;
  updateHeroSlider();
}

function restartHeroAutoplay() {
  clearInterval(heroTimer);
  const slides = (DATA.heroSlides || []).slice(0, MAX_SLIDES);
  if (slides.length <= 1) return;
  heroTimer = setInterval(() => {
    heroIndex += 1;
    updateHeroSlider();
  }, 6000);
}

// === CATEGORIAS ===
function renderCategories() {
  const container = $('#categoriesList');
  if (!container) return;

  const allCategories = [{ id: 'todos', name: 'Todos', icon: '✨' }, ...(DATA.categories || [])];
  container.innerHTML = allCategories
    .map(
      (cat) => `
      <button type="button" class="category-pill ${activeCategory === cat.id ? 'active' : ''}" data-cat="${cat.id}">
        ${cat.icon ? `${cat.icon} ` : ''}${cat.name}
      </button>
    `
    )
    .join('');

  container.querySelectorAll('.category-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      renderCategories();
      renderVehicles();
    });
  });
}

// === FILTRO & LISTA DE VEÍCULOS ===
function getFilteredVehicles() {
  const query = ($('#searchInput')?.value || '').trim().toLowerCase();
  const maxPrice = Number($('#priceFilter')?.value || 0);
  const sort = $('#sortFilter')?.value || 'recent';

  let list = [...(DATA.vehicles || [])];

  if (activeCategory !== 'todos') {
    list = list.filter((v) => String(v.category || '').toLowerCase() === activeCategory.toLowerCase());
  }

  if (query) {
    list = list.filter((v) => {
      const hay = `${v.name || ''} ${v.brand || ''} ${v.year || ''} ${v.color || ''} ${v.transmission || ''}`.toLowerCase();
      return hay.includes(query);
    });
  }

  if (maxPrice > 0) {
    list = list.filter((v) => Number(v.price || 0) <= maxPrice);
  }

  if (sort === 'price_asc') {
    list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
  } else if (sort === 'price_desc') {
    list.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
  } else if (sort === 'year_desc') {
    list.sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
  }

  return list;
}

function getStatusBadge(vehicle) {
  if (vehicle.status === 'reserved') return '<span class="badge badge--reserved">Reservado</span>';
  if (vehicle.status === 'sold') return '<span class="badge badge--sold">Vendido</span>';
  if (vehicle.badge) return `<span class="badge badge--primary">${vehicle.badge}</span>`;
  return '';
}

function buildWhatsappUrl(message) {
  const phone = String(DATA.config.whatsapp || '').replace(/\D/g, '');
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function renderVehicles() {
  const container = $('#vehiclesContainer');
  const vehicles = getFilteredVehicles();

  $('#resultsCount').textContent = `${vehicles.length} ${vehicles.length === 1 ? 'veículo' : 'veículos'}`;

  if (vehicles.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Nenhum veículo encontrado</h3>
        <p>Tente limpar os filtros ou selecionar outra categoria.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `<div class="vehicles-grid">${vehicles
    .map((v) => {
      const imgs = getVehicleImages(v);
      const waMsg = `Olá! Tenho interesse no veículo ${v.brand || ''} ${v.name} (${v.year || ''}) anunciado por ${formatBRL(v.price)}.`;
      const metaParts = [v.year, v.km ? `${v.km} km` : '', v.transmission, v.color].filter(Boolean);

      return `
        <article class="vehicle-card">
          <div class="vehicle-card__media" data-open-id="${v.id}">
            <img src="${imgs[0]}" alt="${v.name}" loading="lazy" />
            <div class="vehicle-card__badges">
              <div>${getStatusBadge(v)}</div>
              ${imgs.length > 1 ? `<span class="badge badge--photos">📷 ${imgs.length}</span>` : ''}
            </div>
          </div>
          <div class="vehicle-card__body">
            <span class="vehicle-card__brand">${v.brand || 'Veículo'}</span>
            <h3 class="vehicle-card__title" data-open-id="${v.id}">${v.name}</h3>
            <p class="vehicle-card__meta">${metaParts.join(' • ')}</p>
            <p class="vehicle-card__price">${formatBRL(v.price)}</p>
            <div class="vehicle-card__actions">
              <button type="button" class="btn-outline" data-open-id="${v.id}">Ver ficha</button>
              <a href="${buildWhatsappUrl(waMsg)}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp">WhatsApp</a>
            </div>
          </div>
        </article>
      `;
    })
    .join('')}</div>`;

  container.querySelectorAll('[data-open-id]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.getAttribute('data-open-id');
      const found = DATA.vehicles.find((item) => String(item.id) === String(id));
      if (found) openVehicleModal(found);
    });
  });
}

// === MODAL DO VEÍCULO (GALERIA ATÉ 5 FOTOS) ===
function openVehicleModal(vehicle) {
  currentVehicle = vehicle;
  currentGallery = getVehicleImages(vehicle);
  currentPhotoIndex = 0;

  $('#modalBrand').textContent = vehicle.brand || 'Veículo';
  $('#modalTitle').textContent = vehicle.name;
  $('#modalPrice').textContent = formatBRL(vehicle.price);
  $('#modalDescription').textContent = vehicle.description || 'Consulte mais detalhes com nossa equipe pelo WhatsApp.';
  $('#modalBadge').innerHTML = getStatusBadge(vehicle);

  const specs = [
    { label: 'Ano', val: vehicle.year },
    { label: 'KM', val: vehicle.km ? `${vehicle.km} km` : '' },
    { label: 'Câmbio', val: vehicle.transmission },
    { label: 'Cor', val: vehicle.color },
    { label: 'Motor', val: vehicle.engine },
    { label: 'Combustível', val: vehicle.fuel },
  ].filter((s) => s.val);

  $('#modalSpecs').innerHTML = specs
    .map((s) => `<div class="spec-chip"><small>${s.label}</small><strong>${s.val}</strong></div>`)
    .join('');

  const defaultEntry = Math.round((Number(vehicle.price || 0) * 0.2) / 1000) * 1000;
  $('#simEntry').value = defaultEntry;
  $('#simMonths').value = '48';

  renderModalGallery();
  updateSimulation();
  updateModalInterestButton();

  $('#vehicleModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeVehicleModal() {
  $('#vehicleModal').classList.remove('open');
  document.body.style.overflow = '';
  currentVehicle = null;
}

function renderModalGallery() {
  const total = currentGallery.length;
  currentPhotoIndex = ((currentPhotoIndex % total) + total) % total;

  $('#modalImage').src = currentGallery[currentPhotoIndex];
  $('#modalImage').alt = currentVehicle?.name || 'Veículo';
  $('#modalPhotoCounter').textContent = `${currentPhotoIndex + 1} / ${total}`;

  const showArrows = total > 1;
  $('#modalPrevPhoto').style.display = showArrows ? 'flex' : 'none';
  $('#modalNextPhoto').style.display = showArrows ? 'flex' : 'none';

  const thumbs = $('#modalThumbs');
  if (total <= 1) {
    thumbs.style.display = 'none';
    thumbs.innerHTML = '';
    return;
  }

  thumbs.style.display = 'flex';
  thumbs.innerHTML = currentGallery
    .map(
      (img, i) => `
      <button type="button" class="modal__thumb ${i === currentPhotoIndex ? 'active' : ''}" data-photo="${i}" aria-label="Foto ${i + 1}">
        <img src="${img}" alt="Foto ${i + 1}" />
      </button>
    `
    )
    .join('');

  thumbs.querySelectorAll('.modal__thumb').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentPhotoIndex = Number(btn.dataset.photo);
      renderModalGallery();
    });
  });
}

function updateSimulation() {
  if (!currentVehicle) return;
  const price = Number(currentVehicle.price || 0);
  const entry = Math.max(0, Number($('#simEntry').value || 0));
  const months = Math.max(1, Number($('#simMonths').value || 48));
  const rate = (Number(DATA.config.financingRateMonthly) || 1.49) / 100;
  const financed = Math.max(0, price - entry);

  let installment = 0;
  if (financed > 0) {
    installment = (financed * (rate * Math.pow(1 + rate, months))) / (Math.pow(1 + rate, months) - 1);
  }

  const simText =
    financed <= 0
      ? 'Pagamento à vista (sem saldo financiado)'
      : `${months}x de ${formatBRL(Math.round(installment))} (entrada de ${formatBRL(entry)})`;

  $('#simResult').textContent = `Estimativa: ${simText}`;

  const waMsg = `Olá! Gostei do veículo ${currentVehicle.brand || ''} ${currentVehicle.name} (${currentVehicle.year || ''}) - ${formatBRL(price)}. Simulação: ${simText}. Pode me passar mais detalhes?`;
  $('#modalWhatsappBtn').href = buildWhatsappUrl(waMsg);
}

// === LISTA DE INTERESSE ===
function loadInterestList() {
  try {
    const saved = localStorage.getItem(getStorageKey('interest'));
    interestList = saved ? JSON.parse(saved) : [];
  } catch {
    interestList = [];
  }
  renderInterestDrawer();
}

function saveInterestList() {
  localStorage.setItem(getStorageKey('interest'), JSON.stringify(interestList));
  renderInterestDrawer();
  updateModalInterestButton();
}

function toggleInterest(vehicle) {
  const exists = interestList.some((v) => String(v.id) === String(vehicle.id));
  if (exists) {
    interestList = interestList.filter((v) => String(v.id) !== String(vehicle.id));
    showToast('Removido da lista de interesse.');
  } else {
    interestList.push({
      id: vehicle.id,
      name: vehicle.name,
      brand: vehicle.brand,
      year: vehicle.year,
      price: vehicle.price,
      image: getVehicleImages(vehicle)[0],
    });
    showToast('Adicionado à sua lista de interesse!');
  }
  saveInterestList();
}

function updateModalInterestButton() {
  const btn = $('#modalInterestBtn');
  if (!btn || !currentVehicle) return;
  const saved = interestList.some((v) => String(v.id) === String(currentVehicle.id));
  btn.classList.toggle('saved', saved);
  btn.textContent = saved ? '♥ Salvo na Lista' : '♡ Salvar na Lista';
}

function renderInterestDrawer() {
  const count = interestList.length;
  $('#interestBadge').textContent = count;
  $('#floatingCount').textContent = count;
  $('#floatingInterestBar').style.display = count > 0 ? 'flex' : 'none';

  const itemsEl = $('#drawerItems');
  const footerEl = $('#drawerFooter');

  if (count === 0) {
    itemsEl.innerHTML = '<div class="empty-state"><p>Você ainda não salvou nenhum veículo na lista de interesse.</p></div>';
    footerEl.style.display = 'none';
    return;
  }

  footerEl.style.display = 'block';
  itemsEl.innerHTML = interestList
    .map(
      (item) => `
      <div class="drawer-item">
        <img src="${resolveImg(item.image)}" alt="${item.name}" />
        <div class="drawer-item__info">
          <div class="drawer-item__name">${item.brand ? `${item.brand} ` : ''}${item.name} ${item.year ? `(${item.year})` : ''}</div>
          <div class="drawer-item__price">${formatBRL(item.price)}</div>
        </div>
        <button type="button" class="drawer-item__remove" data-remove-id="${item.id}" aria-label="Remover">✕</button>
      </div>
    `
    )
    .join('');

  itemsEl.querySelectorAll('[data-remove-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-remove-id');
      interestList = interestList.filter((v) => String(v.id) !== String(id));
      saveInterestList();
    });
  });
}

function openDrawer() {
  $('#interestDrawer').classList.add('open');
  $('#drawerOverlay').classList.add('open');
}

function closeDrawer() {
  $('#interestDrawer').classList.remove('open');
  $('#drawerOverlay').classList.remove('open');
}

// === EVENTOS ===
function setupEvents() {
  setupSecretAdminTrigger();

  $('#heroPrevBtn').addEventListener('click', () => {
    heroIndex -= 1;
    updateHeroSlider();
    restartHeroAutoplay();
  });

  $('#heroNextBtn').addEventListener('click', () => {
    heroIndex += 1;
    updateHeroSlider();
    restartHeroAutoplay();
  });

  // Swipe no carrossel mobile
  let touchStartX = 0;
  $('#heroViewport').addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  $('#heroViewport').addEventListener('touchend', (e) => {
    const diff = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(diff) > 40) {
      heroIndex += diff < 0 ? 1 : -1;
      updateHeroSlider();
      restartHeroAutoplay();
    }
  }, { passive: true });

  const searchInput = $('#searchInput');
  const searchClear = $('#searchClear');
  searchInput.addEventListener('input', () => {
    searchClear.style.display = searchInput.value ? 'block' : 'none';
    renderVehicles();
  });
  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    searchClear.style.display = 'none';
    renderVehicles();
  });

  $('#priceFilter').addEventListener('change', renderVehicles);
  $('#sortFilter').addEventListener('change', renderVehicles);

  $('#modalClose').addEventListener('click', closeVehicleModal);
  $('#vehicleModal').addEventListener('click', (e) => {
    if (e.target.id === 'vehicleModal') closeVehicleModal();
  });
  $('#modalPrevPhoto').addEventListener('click', () => {
    currentPhotoIndex -= 1;
    renderModalGallery();
  });
  $('#modalNextPhoto').addEventListener('click', () => {
    currentPhotoIndex += 1;
    renderModalGallery();
  });
  $('#simEntry').addEventListener('input', updateSimulation);
  $('#simMonths').addEventListener('change', updateSimulation);
  $('#modalInterestBtn').addEventListener('click', () => {
    if (currentVehicle) toggleInterest(currentVehicle);
  });

  $('#interestToggleBtn').addEventListener('click', openDrawer);
  $('#floatingInterestBar').addEventListener('click', openDrawer);
  $('#drawerCloseBtn').addEventListener('click', closeDrawer);
  $('#drawerOverlay').addEventListener('click', closeDrawer);

  $('#sendInterestWhatsappBtn').addEventListener('click', () => {
    if (interestList.length === 0) return;
    const name = ($('#leadName').value || '').trim();
    const note = ($('#leadNote').value || '').trim();
    const lines = [
      `Olá! ${name ? `Me chamo ${name} e ` : ''}tenho interesse nestes veículos da ${DATA.config.storeName}:`,
      '',
      ...interestList.map((v, i) => `${i + 1}. ${v.brand ? `${v.brand} ` : ''}${v.name} (${v.year || ''}) — ${formatBRL(v.price)}`),
    ];
    if (note) lines.push('', `Observação: ${note}`);
    window.open(buildWhatsappUrl(lines.join('\n')), '_blank', 'noopener,noreferrer');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeVehicleModal();
      closeDrawer();
    } else if (currentVehicle && e.key === 'ArrowLeft') {
      currentPhotoIndex -= 1;
      renderModalGallery();
    } else if (currentVehicle && e.key === 'ArrowRight') {
      currentPhotoIndex += 1;
      renderModalGallery();
    }
  });

  window.addEventListener('scroll', () => {
    $('#header')?.classList.toggle('scrolled', window.scrollY > 10);
  });
}

async function init() {
  await loadData();
  applyBranding();
  renderHeroSlider();
  renderCategories();
  renderVehicles();
  loadInterestList();
  setupEvents();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
