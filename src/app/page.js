'use client';

import { useState, useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

// Copias de SVG Assets para fallback local
const SVG_ASSETS = {
    ebike: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23131b2e"/><circle cx="30" cy="65" r="16" fill="none" stroke="%23ff4d24" stroke-width="4"/><circle cx="70" cy="65" r="16" fill="none" stroke="%23ff4d24" stroke-width="4"/><path d="M30 65 L 45 65 L 58 42 L 70 65 M45 65 L 38 42 L 60 42 L 66 28 L 74 28" fill="none" stroke="%238b5cf6" stroke-width="4" stroke-linecap="round"/><path d="M38 42 L 30 42" fill="none" stroke="%238b5cf6" stroke-width="4" stroke-linecap="round"/><path d="M58 42 L 54 28 L 44 28" fill="none" stroke="%238b5cf6" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="55" r="5" fill="%23ff8c00"/></svg>`,
    laptop: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23131b2e"/><rect x="25" y="25" width="50" height="34" rx="4" fill="none" stroke="%238b5cf6" stroke-width="4"/><path d="M15 65 L 85 65 C 88 65 88 69 85 69 L 15 69 C 12 69 12 65 15 65 Z" fill="%23ff4d24"/><line x1="45" y1="65" x2="55" y2="65" stroke="%23fff" stroke-width="3" stroke-linecap="round"/></svg>`,
    headphones: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23131b2e"/><path d="M25 55 C 25 25, 75 25, 75 55" fill="none" stroke="%238b5cf6" stroke-width="5" stroke-linecap="round"/><rect x="18" y="50" width="12" height="22" rx="6" fill="%23ff4d24"/><rect x="70" y="50" width="12" height="22" rx="6" fill="%23ff4d24"/><path d="M24 55 L 24 65 M76 55 L 76 65" stroke="%23ff8c00" stroke-width="2"/></svg>`,
    keyboard: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23131b2e"/><rect x="15" y="32" width="70" height="36" rx="6" fill="none" stroke="%238b5cf6" stroke-width="4"/><rect x="22" y="39" width="8" height="8" rx="2" fill="%23ff4d24"/><rect x="34" y="39" width="8" height="8" rx="2" fill="%23ff8c00"/><rect x="46" y="39" width="8" height="8" rx="2" fill="%23ff8c00"/><rect x="58" y="39" width="8" height="8" rx="2" fill="%23ff8c00"/><rect x="70" y="39" width="8" height="8" rx="2" fill="%23ff4d24"/><rect x="22" y="51" width="8" height="8" rx="2" fill="%23ff8c00"/><rect x="34" y="51" width="32" height="8" rx="2" fill="%238b5cf6"/><rect x="70" y="51" width="8" height="8" rx="2" fill="%23ff8c00"/></svg>`,
    watch: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23131b2e"/><rect x="40" y="10" width="20" height="80" rx="4" fill="%231e293b" stroke="%23222e47" stroke-width="2"/><circle cx="50" cy="50" r="22" fill="%23121826" stroke="%238b5cf6" stroke-width="4"/><circle cx="50" cy="50" r="17" fill="none" stroke="%23ff4d24" stroke-width="1.5" stroke-dasharray="4 2"/><path d="M50 50 L 50 36 M50 50 L 60 50" stroke="%23f8fafc" stroke-width="3" stroke-linecap="round"/></svg>`,
    fryer: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23131b2e"/><path d="M30 25 L 70 25 C 75 25, 75 75, 70 75 L 30 75 C 25 75, 25 25, 30 25 Z" fill="none" stroke="%238b5cf6" stroke-width="4"/><rect x="38" y="32" width="24" height="12" rx="3" fill="%231e293b" stroke="%23ff4d24" stroke-width="2"/><path d="M30 52 L 70 52" stroke="%23222e47" stroke-width="2"/><path d="M50 58 L 50 68 L 40 68" fill="none" stroke="%23ff4d24" stroke-width="4" stroke-linecap="round"/></svg>`,
    generic: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23131b2e"/><path d="M50 25 L 75 45 L 75 75 L 25 75 L 25 45 Z" fill="none" stroke="%238b5cf6" stroke-width="4"/><circle cx="50" cy="53" r="8" fill="%23ff4d24"/></svg>`
};

const DEFAULT_OFFERS = [
    {
        id: "offer-1",
        title: "Bicicleta Eléctrica Inteligente Smart E-Bike V2 - Autonomía 80km",
        desc: "Increíble bicicleta eléctrica de aleación de aluminio con motor de 250W. Equipamiento premium con batería de litio removible de 36V 10Ah, frenos de disco dobles y 3 modos de conducción inteligente. Perfecta para movilidad urbana sostenible.",
        price: 13999,
        oldPrice: 22999,
        store: "AliExpress",
        category: "Deportes",
        image: "/images/smart_ebike.jpg",
        link: "https://es.aliexpress.com/w/wholesale-ebike.html",
        temp: 145,
        createdDate: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
        voted: null
    },
    {
        id: "offer-2",
        title: "Consola Nintendo Switch Modelo OLED - Joy-Con Blanco",
        desc: "Disfruta de tus juegos favoritos con una increíble pantalla OLED de 7 pulgadas, colores vibrantes y alto contraste. Incluye base con puerto LAN, 64 GB de almacenamiento interno y audio mejorado.",
        price: 5299,
        oldPrice: 8999,
        store: "Amazon",
        category: "Videojuegos",
        image: "/images/nintendo_switch.jpg",
        link: "https://www.amazon.com.mx/dp/B098RL6SBJ?tag=chollohuntermx-20",
        temp: 210,
        createdDate: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
        voted: null
    },
    {
        id: "offer-7",
        title: "Consola PlayStation 5 Slim 1TB Edición Estándar con Lector",
        desc: "La nueva consola de videojuegos PS5 en su versión Slim más compacta. Cuenta con disco de estado sólido SSD de 1TB de ultra alta velocidad, gatillos adaptativos y tecnología de audio 3D. Incluye un control inalámbrico DualSense original.",
        price: 8499,
        oldPrice: 11999,
        store: "Amazon",
        category: "Videojuegos",
        image: "/images/console.jpg",
        link: "https://www.amazon.com.mx/dp/B08H75RTZ8?tag=chollohuntermx-20",
        temp: 198,
        createdDate: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
        voted: null
    },
    {
        id: "offer-3",
        title: "Audífonos Inalámbricos Sony WH-1000XM5 Cancelación de Ruido Activa",
        desc: "Los reyes indiscutibles de la cancelación de ruido ahora a un precio espectacular. Disfruta de hasta 30 horas de batería, controles táctiles intuitivos, audio de alta resolución y estuche de viaje premium incluido.",
        price: 5499,
        oldPrice: 8499,
        store: "Amazon",
        category: "Tecnología",
        image: "/images/headphones.jpg",
        link: "https://www.amazon.com.mx/dp/B09XS7JWHH?tag=chollohuntermx-20",
        temp: 185,
        createdDate: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
        voted: null
    },
    {
        id: "offer-9",
        title: "Dron Profesional AeroNav 4K Pro - Estabilización de 3 Ejes",
        desc: "Dron cuadricóptero profesional con cámara 4K UHD. Posee un alcance de transmisión de hasta 5km de distancia, batería inteligente con duración de 30 minutos de vuelo continuo y GPS dual para un retorno seguro a casa.",
        price: 6999,
        oldPrice: 9999,
        store: "eBay",
        category: "Tecnología",
        image: "/images/drone.jpg",
        link: "https://www.ebay.com/sch/i.html?_nkw=drone",
        temp: 130,
        createdDate: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
        voted: null
    },
    {
        id: "offer-4",
        title: "Teclado Mecánico Custom Keychron Q1 Max RGB - Switches Brown",
        desc: "Teclado mecánico premium layout 75% hot-swappable. Conexión inalámbrica dual de 2.4GHz y Bluetooth 5.1. Cuenta con un cuerpo de aluminio sólido CNC y amortiguación de sonido de doble junta.",
        price: 2999,
        oldPrice: 4299,
        store: "eBay",
        category: "Videojuegos",
        image: "/images/keyboard.jpg",
        link: "https://www.ebay.com/sch/i.html?_nkw=Keychron+Q1",
        temp: 85,
        createdDate: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
        voted: null
    },
    {
        id: "offer-5",
        title: "Reloj Inteligente Honor Choice Infowear Watch 2i AMOLED 1.85\"",
        desc: "Increíble smartwatch con pantalla AMOLED de 1.85 pulgadas, batería de ultra larga duración de hasta 14 días y monitoreo de salud completo (SpO2, frecuencia cardíaca, sueño). Diseño elegante y deportivo.",
        price: 1199,
        oldPrice: 1899,
        store: "MercadoLibre",
        category: "Tecnología",
        image: "/images/smartwatch.jpg",
        link: "https://www.mercadolibre.com.mx/social/pds?matt_word=ojwi20240301114254&matt_tool=91791141&forceInApp=true&ref=BK7AZFbJ%2BmQp1Q0AWXajYDocl2k9%2FJ9Wt0C%2FR6KAkzTK%2B1VMDq4X9VR1occJZ2GlWun%2BJR6stOuWL3rDzFojVwZwSbpkZcqT1Y397n87R0D5GJ%2BUOsuibIVDN9FQAQ%2FRdDzzuE9Meif9gjn2X%2FKeWbo97FcneKdJ7a8utL1S21HAAmrVdSuNVa3zyEYkEeZmYi97Zf5fQGCK6Z622aZmPDF7CAU4SkFBW8%2Bk2w%3D%3D",
        temp: 112,
        createdDate: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
        voted: null
    },
    {
        id: "offer-8",
        title: "Tenis Deportivos Running Aeon Flightforce - Amortiguación Máxima",
        desc: "Diseño ergonómico y ultra-ligero para corredores exigentes. Suela con tecnología de retorno de energía activa y malla tejida transpirable. Gran agarre en asfalto húmedo y seco.",
        price: 1599,
        oldPrice: 2499,
        store: "AliExpress",
        category: "Moda",
        image: "/images/sneakers.jpg",
        link: "https://es.aliexpress.com/w/wholesale-sneakers.html",
        temp: 95,
        createdDate: new Date(Date.now() - 1000 * 60 * 60 * 42).toISOString(),
        voted: null
    },
    {
        id: "offer-6",
        title: "Freidora de Aire Digital Cecotec Cecofry Dual 9000 - Capacidad 9 Litros",
        desc: "Freidora de aire con doble cubeta y temperatura regulable independiente. Cuenta con 2850W de potencia, 8 menús preconfigurados y tecnología PerfectCook para acabados crujientes.",
        price: 1999,
        oldPrice: 3499,
        store: "AliExpress",
        category: "Hogar",
        image: "/images/air_fryer.jpg",
        link: "https://es.aliexpress.com/w/wholesale-air-fryer.html",
        temp: 72,
        createdDate: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        voted: null
    }
];

const getStoreIcon = (store) => {
    if (!store) return null;
    const storeLower = store.toLowerCase();
    if (storeLower.includes('amazon')) {
        return <><i className="fa-brands fa-amazon" style={{ color: '#ff9900' }}></i> {store}</>;
    }
    if (storeLower.includes('aliexpress')) {
        return <><i className="fa-solid fa-cart-shopping" style={{ color: '#e62e04' }}></i> {store}</>;
    }
    if (storeLower.includes('ebay')) {
        return <><i className="fa-brands fa-ebay" style={{ color: '#0064d2', fontWeight: 800 }}></i> {store}</>;
    }
    if (storeLower.includes('walmart')) {
        return <><i className="fa-solid fa-circle-nodes" style={{ color: '#ffc120' }}></i> {store}</>;
    }
    if (storeLower.includes('mercado') || storeLower.includes('libre')) {
        return <><i className="fa-solid fa-handshake" style={{ color: '#ffe600' }}></i> {store}</>;
    }
    return <><i className="fa-solid fa-store" style={{ color: '#8b5cf6' }}></i> {store}</>;
};

const getOfferCountry = (offer) => {
    if (!offer || !offer.id) return 'MX';
    if (offer.id.startsWith('ch-mx-')) return 'MX';
    if (offer.id.startsWith('ch-us-')) return 'US';
    if (offer.id.startsWith('ch-es-')) return 'ES';
    if (offer.id.startsWith('ch-uk-')) return 'UK';
    if (offer.id.startsWith('ch-de-')) return 'DE';
    if (offer.id.startsWith('ch-fr-')) return 'FR';
    if (offer.id.startsWith('ch-cn-')) return 'CN';
    if (offer.id.startsWith('ch-jp-')) return 'JP';
    return 'MX'; // Por defecto es México
};

const getCountryFlag = (countryCode) => {
    switch (countryCode) {
        case 'MX': return '🇲🇽';
        case 'US': return '🇺🇸';
        case 'ES': return '🇪🇸';
        case 'UK': return '🇬🇧';
        case 'DE': return '🇩🇪';
        case 'FR': return '🇫🇷';
        case 'CN': return '🇨🇳';
        case 'JP': return '🇯🇵';
        default: return '🇲🇽';
    }
};

export default function Home() {
    // --- States ---
    const [offers, setOffers] = useState([]);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [priceAlerts, setPriceAlerts] = useState([]);
    const [comments, setComments] = useState([]);
    const [newCommentContent, setNewCommentContent] = useState('');
    const [isLoadingComments, setIsLoadingComments] = useState(false);
    const [activeTab, setActiveTab] = useState('home'); // 'home' | 'alerts'
    const [activeCategory, setActiveCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearchQuery(searchQuery);
        }, 400);
        return () => {
            clearTimeout(handler);
        };
    }, [searchQuery]);

    const [filterStore, setFilterStore] = useState('all');
    const [filterSort, setFilterSort] = useState('hottest');
    const [filterCountry, setFilterCountry] = useState('all');
    
    // --- Auth States ---
    const [user, setUser] = useState(null);
    const [myVotes, setMyVotes] = useState({});
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup' | 'magic'
    const [authEmail, setAuthEmail] = useState('');
    const [authPassword, setAuthPassword] = useState('');
    const [isAuthLoading, setIsAuthLoading] = useState(false);
    
    // --- Price History State (Fase 4) ---
    const [priceHistory, setPriceHistory] = useState([]);
    
    // --- Analytics States (Fase 6) ---
    const [analyticsData, setAnalyticsData] = useState({
        totalClicks: 0,
        clicksByStore: {},
        clicksByCountry: {},
        topProducts: [],
        isLoading: false
    });
    
    // UI Modals
    const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    
    // Details Modal Data
    const [selectedOffer, setSelectedOffer] = useState(null);
    const [alertTargetPrice, setAlertTargetPrice] = useState('');
    const [alertUserEmail, setAlertUserEmail] = useState('');
    
    // Scraper AI Simulator
    const [scrapeUrl, setScrapeUrl] = useState('');
    const [isScraping, setIsScraping] = useState(false);
    const [scrapeSuccess, setScrapeSuccess] = useState(false);

    // Form inputs for new Offer
    const [formTitle, setFormTitle] = useState('');
    const [formPrice, setFormPrice] = useState('');
    const [formOldPrice, setFormOldPrice] = useState('');
    const [formStore, setFormStore] = useState('Amazon');
    const [formCategory, setFormCategory] = useState('Tecnología');
    const [formLink, setFormLink] = useState('');
    const [formImage, setFormImage] = useState('');
    const [formDesc, setFormDesc] = useState('');

    // Chart.js refs
    const chartCanvasRef = useRef(null);
    const chartInstanceRef = useRef(null);
    
    // Toast state
    const [toasts, setToasts] = useState([]);

    // --- Loading State and Fetching ---
    useEffect(() => {
        // Limpiar el localStorage si tiene ofertas viejas con links de prueba rotos (Fase 6 Cache-Buster)
        if (typeof window !== 'undefined') {
            const local = localStorage.getItem("chollohunter_offers");
            if (local && (local.includes("B0SONYXM5") || local.includes("B0EXAMPLE") || local.includes("B0PS5SLIM") || local.includes("B0TICWATCH5") || local.includes("B09Y2MY138") || local.includes("B0CLF32PML") || local.includes("B0CF1WYZT6") || local.includes("B0C2Y2472F") || !local.includes("Honor Choice") || !local.includes("Nintendo Switch") || !local.includes("wholesale-ebike"))) {
                localStorage.removeItem("chollohunter_offers");
            }

            // Registrar Service Worker para Notificaciones Push (Fase 5)
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.register('/sw.js')
                    .then(reg => console.log('✅ Service Worker registrado para Push:', reg.scope))
                    .catch(err => console.error('❌ Error al registrar Service Worker:', err));
            }
        }
        loadInitialData();
    }, []);

    // Escuchador de sesión de Supabase Auth
    useEffect(() => {
        if (supabase) {
            // Obtener sesión actual
            supabase.auth.getSession().then(({ data: { session } }) => {
                setUser(session?.user ?? null);
                if (session?.user) {
                    fetchUserVotes(session.user.id);
                }
                fetchUserAlerts();
            });

            // Escuchar cambios de sesión
            const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
                setUser(session?.user ?? null);
                if (session?.user) {
                    fetchUserVotes(session.user.id);
                } else {
                    setMyVotes({});
                }
                fetchUserAlerts();
            });

            return () => subscription.unsubscribe();
        }
    }, []);

    const fetchUserVotes = async (userId) => {
        if (supabase) {
            try {
                const { data, error } = await supabase
                    .from('votes')
                    .select('offer_id, vote_type')
                    .eq('user_id', userId);
                if (!error && data) {
                    const votesMap = {};
                    data.forEach(v => {
                        votesMap[v.offer_id] = v.vote_type;
                    });
                    setMyVotes(votesMap);
                }
            } catch (err) {
                console.error("Error al obtener votos del usuario:", err);
            }
        }
    };

    const handleAuthSubmit = async (e) => {
        e.preventDefault();
        if (!supabase) {
            showToast("Supabase no está configurado.", "info");
            return;
        }
        setIsAuthLoading(true);
        try {
            if (authMode === 'login') {
                const { error } = await supabase.auth.signInWithPassword({
                    email: authEmail,
                    password: authPassword
                });
                if (error) throw error;
                showToast("¡Sesión iniciada! Bienvenido de vuelta.", "success");
                setIsAuthModalOpen(false);
                setAuthPassword('');
            } else if (authMode === 'signup') {
                const { error } = await supabase.auth.signUp({
                    email: authEmail,
                    password: authPassword
                });
                if (error) throw error;
                showToast("¡Registro completo! Revisa tu correo de confirmación.", "success");
                setIsAuthModalOpen(false);
                setAuthPassword('');
            } else if (authMode === 'magic') {
                const { error } = await supabase.auth.signInWithOtp({
                    email: authEmail,
                    options: {
                        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : ''
                    }
                });
                if (error) throw error;
                showToast("¡Enlace de acceso enviado! Revisa tu correo.", "success");
                setIsAuthModalOpen(false);
            }
        } catch (err) {
            showToast(err.message || "Error al autenticar", "info");
        } finally {
            setIsAuthLoading(false);
        }
    };

    const handleLogout = async () => {
        if (supabase) {
            await supabase.auth.signOut();
            showToast("Sesión cerrada con éxito", "info");
        }
    };

    const handleOAuthLogin = async (provider) => {
        if (!supabase) {
            showToast("Supabase no está configurado.", "info");
            return;
        }
        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider: provider,
                options: {
                    redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined
                }
            });
            if (error) throw error;
        } catch (err) {
            showToast(err.message || `Error al iniciar sesión con ${provider}`, "info");
        }
    };

    const ITEMS_PER_PAGE = 12;

    const fetchOffersPage = async (pageNumber, append = false) => {
        if (!supabase) {
            loadOffersFromLocalStorage();
            setHasMore(false);
            return;
        }

        setIsLoadingMore(true);
        try {
            const start = pageNumber * ITEMS_PER_PAGE;
            const end = start + ITEMS_PER_PAGE - 1;

            let query = supabase.from('offers').select('*');

            // 1. Filtro de búsqueda (debounced)
            if (debouncedSearchQuery.trim() !== '') {
                query = query.or(`title.ilike.%${debouncedSearchQuery.trim()}%,desc.ilike.%${debouncedSearchQuery.trim()}%`);
            }

            // 2. Filtro de categoría
            if (activeCategory !== 'all') {
                query = query.eq('category', activeCategory);
            }

            // 3. Filtro de país
            if (filterCountry !== 'all') {
                query = query.ilike('id', `ch-${filterCountry.toLowerCase()}-%`);
            }

            // 4. Filtro de tienda
            if (filterStore !== 'all') {
                query = query.ilike('store', `%${filterStore}%`);
            }

            // 5. Ordenamiento
            if (filterSort === 'hottest') {
                query = query.order('temp', { ascending: false });
            } else if (filterSort === 'newest') {
                query = query.order('created_date', { ascending: false });
            } else if (filterSort === 'price-low') {
                query = query.order('price', { ascending: true });
            } else if (filterSort === 'discount') {
                query = query.order('temp', { ascending: false });
            }

            // 6. Rango
            query = query.range(start, end);

            const { data, error } = await query;

            if (error) throw error;

            if (data) {
                const mapped = data.map(item => ({
                    ...item,
                    oldPrice: Number(item.old_price),
                    createdDate: item.created_date,
                }));

                if (append) {
                    setOffers(prev => [...prev, ...mapped]);
                } else {
                    setOffers(mapped);
                }

                if (data.length < ITEMS_PER_PAGE) {
                    setHasMore(false);
                } else {
                    setHasMore(true);
                }
            } else {
                setHasMore(false);
            }
        } catch (err) {
            console.error("Fallo al conectar con Supabase, usando LocalStorage:", err.message);
            if (!append) {
                loadOffersFromLocalStorage();
                setHasMore(false);
            }
        } finally {
            setIsLoadingMore(false);
        }
    };

    const handleLoadMore = async () => {
        if (isLoadingMore || !hasMore) return;
        const nextPage = page + 1;
        setPage(nextPage);
        await fetchOffersPage(nextPage, true);
    };

    const fetchUserAlerts = async () => {
        if (supabase) {
            try {
                const { data, error } = await supabase
                    .from('alerts')
                    .select('*')
                    .order('created_at', { ascending: false });

                if (!error && data) {
                    const mapped = data.map(item => ({
                        id: item.id,
                        productId: item.product_id,
                        productTitle: item.product_title,
                        productImage: item.product_image,
                        targetPrice: Number(item.target_price),
                        userEmail: item.user_email,
                        currentPrice: Number(item.current_price),
                        userId: item.user_id
                    }));
                    setPriceAlerts(mapped);
                } else {
                    loadAlertsFromLocalStorage();
                }
            } catch (err) {
                console.error("Fallo al obtener alertas de Supabase:", err);
                loadAlertsFromLocalStorage();
            }
        } else {
            loadAlertsFromLocalStorage();
        }
    };

    const loadInitialData = async () => {
        // 1. Fetch Alerts (Offers are loaded automatically by filters useEffect)
        await fetchUserAlerts();
    };

    // Disparar carga de ofertas cuando cambian los filtros o la búsqueda (debounced)
    useEffect(() => {
        setPage(0);
        fetchOffersPage(0, false);
    }, [debouncedSearchQuery, activeCategory, filterCountry, filterStore, filterSort]);

    const loadOffersFromLocalStorage = () => {
        const local = localStorage.getItem("chollohunter_offers");
        if (local) {
            try {
                const parsed = JSON.parse(local);
                if (Array.isArray(parsed) && parsed.length > 6) {
                    setOffers(parsed);
                } else {
                    setOffers(DEFAULT_OFFERS);
                    localStorage.setItem("chollohunter_offers", JSON.stringify(DEFAULT_OFFERS));
                }
            } catch (e) {
                setOffers(DEFAULT_OFFERS);
            }
        } else {
            setOffers(DEFAULT_OFFERS);
            localStorage.setItem("chollohunter_offers", JSON.stringify(DEFAULT_OFFERS));
        }
    };

    const loadAlertsFromLocalStorage = () => {
        const local = localStorage.getItem("chollohunter_alerts");
        if (local) {
            try {
                const parsed = JSON.parse(local);
                if (Array.isArray(parsed)) {
                    setPriceAlerts(parsed);
                }
            } catch (e) {}
        }
    };

    // --- Helper Functions ---
    const showToast = (message, type = "success") => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 3300);
    };

    const formatPrice = (val) => {
        return new Intl.NumberFormat("es-MX", {
            style: "currency",
            currency: "MXN",
            minimumFractionDigits: 0
        }).format(val);
    };

    const timeAgo = (dateString) => {
        const created = new Date(dateString);
        const now = new Date();
        const diffMs = now - created;
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffMins < 60) return `hace ${diffMins} min`;
        if (diffHours < 24) return `hace ${diffHours} hr${diffHours > 1 ? 's' : ''}`;
        return `hace ${diffDays} día${diffDays > 1 ? 's' : ''}`;
    };

    // --- Fetch Price History (Fase 4) ---
    useEffect(() => {
        if (!selectedOffer || !isDetailModalOpen) return;

        const fetchHistory = async () => {
            if (supabase) {
                try {
                    const { data, error } = await supabase
                        .from('price_history')
                        .select('price, recorded_at')
                        .eq('offer_id', selectedOffer.id)
                        .order('recorded_at', { ascending: true });

                    if (!error && data) {
                        setPriceHistory(data);
                        return;
                    }
                } catch (err) {
                    console.error("Error al obtener historial de precios:", err);
                }
            }
            setPriceHistory([]);
        };

        fetchHistory();
    }, [selectedOffer, isDetailModalOpen]);

    // --- Analytics System (Fase 6) ---
    const handleRecordClick = async (offer) => {
        if (supabase) {
            try {
                await supabase.from('clicks').insert([{
                    offer_id: offer.id,
                    store: offer.store,
                    country: getOfferCountry(offer)
                }]);
            } catch (err) {
                console.error("Error al registrar click en Supabase:", err);
            }
        }
    };

    const fetchAnalytics = async () => {
        if (!supabase) return;
        setAnalyticsData(prev => ({ ...prev, isLoading: true }));
        try {
            // Obtener todos los clics registrados
            const { data: clicks, error: clicksError } = await supabase
                .from('clicks')
                .select('offer_id, store, country');

            if (clicksError) throw clicksError;

            // Obtener ofertas para enlazar información
            const { data: offersData, error: offersError } = await supabase
                .from('offers')
                .select('id, title, price, image');

            if (offersError) throw offersError;

            if (clicks) {
                const total = clicks.length;

                // 1. Clics por Tienda
                const storeCounts = {};
                clicks.forEach(c => {
                    storeCounts[c.store] = (storeCounts[c.store] || 0) + 1;
                });

                // 2. Clics por País
                const countryCounts = {};
                clicks.forEach(c => {
                    countryCounts[c.country] = (countryCounts[c.country] || 0) + 1;
                });

                // 3. Top Productos (Chollos populares)
                const productClickCounts = {};
                clicks.forEach(c => {
                    productClickCounts[c.offer_id] = (productClickCounts[c.offer_id] || 0) + 1;
                });

                const topProductsList = [];
                Object.keys(productClickCounts).forEach(offerId => {
                    const match = offersData.find(o => o.id === offerId);
                    if (match) {
                        topProductsList.push({
                            id: offerId,
                            title: match.title,
                            price: match.price,
                            image: match.image,
                            clickCount: productClickCounts[offerId]
                        });
                    }
                });

                // Ordenar por clics descendente y limitar a 5
                topProductsList.sort((a, b) => b.clickCount - a.clickCount);
                const top5 = topProductsList.slice(0, 5);

                setAnalyticsData({
                    totalClicks: total,
                    clicksByStore: storeCounts,
                    clicksByCountry: countryCounts,
                    topProducts: top5,
                    isLoading: false
                });
            }
        } catch (err) {
            console.error("Error al cargar analíticas de clics:", err.message);
            setAnalyticsData(prev => ({ ...prev, isLoading: false }));
        }
    };

    // Disparar carga de analíticas al abrir la pestaña correspondiente
    useEffect(() => {
        if (activeTab === 'analytics') {
            fetchAnalytics();
        }
    }, [activeTab]);

    // --- Price Chart Builder ---
    useEffect(() => {
        if (!selectedOffer || !chartCanvasRef.current || !isDetailModalOpen) return;

        if (chartInstanceRef.current) {
            chartInstanceRef.current.destroy();
        }

        let dates = [];
        let prices = [];
        let minRecordedPrice = 0;
        let minRecordedDate = "";

        if (priceHistory && priceHistory.length >= 2) {
            // Usar historial real de la base de datos (Fase 4)
            dates = priceHistory.map(p => new Date(p.recorded_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }));
            prices = priceHistory.map(p => parseFloat(p.price));
            
            minRecordedPrice = Math.min(...prices);
            const minPoint = priceHistory.find(p => parseFloat(p.price) === minRecordedPrice);
            if (minPoint) {
                minRecordedDate = new Date(minPoint.recorded_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });
            }
        } else {
            // Fallback simulado para mantener estética premium si no hay suficientes datos históricos
            const basePrice = selectedOffer.oldPrice;
            const finalPrice = selectedOffer.price;
            minRecordedPrice = basePrice;
            const now = new Date();
            
            for (let i = 30; i >= 0; i--) {
                const d = new Date(now - 1000 * 60 * 60 * 24 * i);
                dates.push(d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }));
                
                let p;
                if (i === 0) {
                    p = finalPrice;
                } else {
                    if (i <= 5) {
                        p = finalPrice + (Math.sin(i) * (finalPrice * 0.03));
                    } else {
                        p = basePrice - ((30 - i) * (basePrice - finalPrice) / 30) + (Math.cos(i) * (basePrice * 0.05));
                    }
                    p = Math.round(p);
                    if (p < finalPrice) p = finalPrice;
                }
                prices.push(p);

                if (p < minRecordedPrice) {
                    minRecordedPrice = p;
                    minRecordedDate = d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });
                }
            }
        }

        // Set labels in DOM helper
        const minPriceSpan = document.getElementById("chart-min-price");
        const minDateSpan = document.getElementById("chart-min-date");
        if (minPriceSpan) minPriceSpan.innerText = formatPrice(minRecordedPrice);
        if (minDateSpan) minDateSpan.innerText = minRecordedDate;

        const ctx = chartCanvasRef.current.getContext('2d');
        chartInstanceRef.current = new Chart(ctx, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [{
                    label: 'Precio (MXN)',
                    data: prices,
                    borderColor: '#8b5cf6',
                    borderWidth: 3,
                    pointBackgroundColor: '#ff4d24',
                    pointBorderColor: '#090d16',
                    pointHoverRadius: 6,
                    fill: true,
                    backgroundColor: (context) => {
                        const chart = context.chart;
                        const {ctx, chartArea} = chart;
                        if (!chartArea) return null;
                        const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                        gradient.addColorStop(0, 'rgba(139, 92, 246, 0.4)');
                        gradient.addColorStop(1, 'rgba(9, 13, 22, 0)');
                        return gradient;
                    },
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#121826',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: '#222e47',
                        borderWidth: 1,
                        displayColors: false,
                        callbacks: {
                            label: function(context) {
                                return `Precio: ${formatPrice(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(34, 46, 71, 0.3)' },
                        ticks: { color: '#94a3b8', font: { family: 'Plus Jakarta Sans', size: 10 } }
                    },
                    y: {
                        grid: { color: 'rgba(34, 46, 71, 0.3)' },
                        ticks: { 
                            color: '#94a3b8', 
                            font: { family: 'Plus Jakarta Sans', size: 10 },
                            callback: function(value) {
                                return formatPrice(value);
                            }
                        }
                    }
                }
            }
        });

        return () => {
            if (chartInstanceRef.current) {
                chartInstanceRef.current.destroy();
            }
        };
    }, [selectedOffer, isDetailModalOpen, priceHistory]);

    // --- Interactive Actions ---

    // 1. Voting logic (Votos vinculados a la cuenta de usuario para control de spam)
    const handleVote = async (id, direction, e) => {
        if (e) e.stopPropagation();

        if (!user) {
            showToast("Inicia sesión para poder calentar o enfriar ofertas", "info");
            setAuthMode('login');
            setIsAuthModalOpen(true);
            return;
        }

        const existingVote = myVotes[id];
        
        // Función auxiliar para actualizar el estado local de inmediato
        const updateLocalVoteState = (newVoteType) => {
            // A) Actualizar mapa de mis votos
            setMyVotes(prev => {
                const copy = { ...prev };
                if (newVoteType === null) {
                    delete copy[id];
                } else {
                    copy[id] = newVoteType;
                }
                return copy;
            });

            // B) Modificar la temperatura en la lista local de ofertas para respuesta instantánea en UI
            setOffers(prevOffers => prevOffers.map(o => {
                if (o.id === id) {
                    let diff = 0;
                    if (newVoteType === null) {
                        diff = existingVote === 'up' ? -1 : 1;
                    } else if (newVoteType === 'up') {
                        diff = existingVote === 'down' ? 2 : 1;
                    } else {
                        diff = existingVote === 'up' ? -2 : -1;
                    }
                    return { ...o, temp: o.temp + diff };
                }
                return o;
            }));
        };

        if (existingVote === direction) {
            // Cancelar el voto anterior
            updateLocalVoteState(null);
            showToast("Voto cancelado", "info");
            
            if (supabase) {
                const { error } = await supabase
                    .from('votes')
                    .delete()
                    .eq('offer_id', id)
                    .eq('user_id', user.id);
                if (error) console.error("Error al cancelar voto en Supabase:", error.message);
            }
        } else {
            // Emitir o cambiar el sentido del voto
            updateLocalVoteState(direction);
            showToast(direction === 'up' ? "¡Oferta calentada! 🔥" : "Oferta enfriada ❄️", direction === 'up' ? "success" : "info");
            
            if (supabase) {
                const { error } = await supabase
                    .from('votes')
                    .upsert({
                        offer_id: id,
                        user_id: user.id,
                        vote_type: direction
                    }, { onConflict: 'offer_id,user_id' });
                if (error) console.error("Error al registrar voto en Supabase:", error.message);
            }
        }
    };

    // 2. Open Detail Modal
    const openOfferDetail = (offer) => {
        setSelectedOffer(offer);
        setAlertTargetPrice(Math.round(offer.price * 0.95));
        setComments([]); // Limpiar comentarios anteriores
        fetchComments(offer.id);
        setIsDetailModalOpen(true);
    };

    // 3. Save Price Alert
    const handleSaveAlert = async () => {
        if (!selectedOffer) return;
        if (!alertTargetPrice || alertTargetPrice <= 0) {
            showToast("Ingresa un precio objetivo válido", "info");
            return;
        }
        if (!alertUserEmail || !alertUserEmail.includes("@")) {
            showToast("Ingresa un correo electrónico válido", "info");
            return;
        }

        const newAlert = {
            id: `alert-${Date.now()}`,
            productId: selectedOffer.id,
            productTitle: selectedOffer.title,
            productImage: selectedOffer.image,
            targetPrice: Number(alertTargetPrice),
            userEmail: alertUserEmail,
            currentPrice: selectedOffer.price,
            userId: user?.id || null
        };

        // Supabase Insert
        if (supabase) {
            try {
                const { error } = await supabase.from('alerts').insert([{
                    id: newAlert.id,
                    product_id: newAlert.productId,
                    product_title: newAlert.productTitle,
                    product_image: newAlert.productImage,
                    target_price: newAlert.targetPrice,
                    user_email: newAlert.userEmail,
                    current_price: newAlert.currentPrice,
                    user_id: user?.id || null
                }]);
                if (error) throw error;
            } catch (err) {
                console.error("Fallo al guardar alerta en Supabase, guardando localmente:", err);
            }
        }

        // Local storage update
        const updatedAlerts = [...priceAlerts, newAlert];
        setPriceAlerts(updatedAlerts);
        localStorage.setItem("chollohunter_alerts", JSON.stringify(updatedAlerts));

        setAlertUserEmail('');
        setIsDetailModalOpen(false);
        showToast("¡Alerta de precio creada!", "secondary");
    };

    // 4. Delete price alert
    const handleDeleteAlert = async (id) => {
        if (supabase) {
            try {
                await supabase.from('alerts').delete().eq('id', id);
            } catch (err) {
                console.error("Fallo al eliminar alerta en Supabase:", err);
            }
        }

        const updated = priceAlerts.filter(a => a.id !== id);
        setPriceAlerts(updated);
        localStorage.setItem("chollohunter_alerts", JSON.stringify(updated));
        showToast("Alerta eliminada", "info");
    };

    // --- FORO DE COMENTARIOS (Fase 3) ---
    const fetchComments = async (offerId) => {
        if (!supabase) return;
        setIsLoadingComments(true);
        try {
            const { data, error } = await supabase
                .from('comments')
                .select('*')
                .eq('offer_id', offerId)
                .order('created_at', { ascending: true });
            if (error) throw error;
            setComments(data || []);
        } catch (err) {
            console.error("Error al obtener comentarios:", err.message);
        } finally {
            setIsLoadingComments(false);
        }
    };

    const handleAddComment = async (e) => {
        e.preventDefault();
        if (!newCommentContent.trim()) return;
        if (!user) {
            showToast("Inicia sesión para poder comentar", "info");
            setAuthMode('login');
            setIsAuthModalOpen(true);
            return;
        }

        try {
            const { data, error } = await supabase
                .from('comments')
                .insert([{
                    offer_id: selectedOffer.id,
                    user_id: user.id,
                    user_email: user.email,
                    content: newCommentContent.trim()
                }])
                .select();

            if (error) throw error;

            if (data && data[0]) {
                setComments(prev => [...prev, data[0]]);
                setNewCommentContent('');
                showToast("¡Comentario publicado!", "success");
            }
        } catch (err) {
            console.error("Error al publicar comentario:", err.message);
            showToast("Error al publicar comentario", "error");
        }
    };

    const handleDeleteComment = async (commentId) => {
        if (!supabase) return;
        try {
            const { error } = await supabase
                .from('comments')
                .delete()
                .eq('id', commentId);
            if (error) throw error;
            setComments(prev => prev.filter(c => c.id !== commentId));
            showToast("Comentario eliminado", "info");
        } catch (err) {
            console.error("Error al eliminar comentario:", err.message);
        }
    };

    // --- NOTIFICACIONES PUSH (Fase 5) ---
    const subscribeToNotifications = async () => {
        if (typeof window === 'undefined') return;
        if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
            showToast("Notificaciones no soportadas en tu navegador", "info");
            return;
        }

        try {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                showToast("Permiso de notificaciones denegado", "info");
                return;
            }

            const registration = await navigator.serviceWorker.ready;
            
            // Llave VAPID pública de prueba (se debe cambiar por una real en producción)
            const VAPID_PUBLIC_KEY = 'BI5mP1y9F1xW-sI5R4tBfGvK7rK_5T4sL3x_fGvK7rK_5T4sL3x_fGvK7rK';

            // Convertir la clave VAPID pública a Uint8Array
            const urlBase64ToUint8Array = (base64String) => {
                const padding = '='.repeat((4 - base64String.length % 4) % 4);
                const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
                const rawData = window.atob(base64);
                const outputArray = new Uint8Array(rawData.length);
                for (let i = 0; i < rawData.length; ++i) {
                    outputArray[i] = rawData.charCodeAt(i);
                }
                return outputArray;
            };

            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
            });

            if (supabase) {
                const { error } = await supabase
                    .from('push_subscriptions')
                    .insert([{
                        user_id: user?.id || null,
                        subscription_json: JSON.stringify(subscription)
                    }]);
                if (error && !error.message.includes("duplicate key")) throw error;
            }

            showToast("¡Notificaciones Push activadas! 🔔", "success");
        } catch (err) {
            console.error("Error al suscribirse a notificaciones push:", err);
            showToast("Error al activar notificaciones", "error");
        }
    };

    // 5. Scrape AI Simulator Form
    const handleScrapeAI = () => {
        if (!scrapeUrl) {
            showToast("Por favor ingresa una URL válida", "info");
            return;
        }

        setIsScraping(true);
        setScrapeSuccess(false);

        setTimeout(() => {
            let mockData = {
                title: "Audífonos Inalámbricos Premium de Diadema Noise-Cancelling",
                price: 1899,
                oldPrice: 3299,
                store: "Amazon",
                category: "Tecnología",
                image: "/images/headphones.jpg",
                desc: "Audífonos premium detectados automáticamente de la tienda. Excelente calidad de sonido HIFI con cancelación activa de ruido."
            };

            const urlLower = scrapeUrl.toLowerCase();
            if (urlLower.includes("amazon")) {
                mockData.store = "Amazon";
                if (urlLower.includes("bike") || urlLower.includes("bici") || urlLower.includes("deporte")) {
                    mockData.title = "Bicicleta Eléctrica Plegable Smart E-Bike V2";
                    mockData.price = 13999;
                    mockData.oldPrice = 22999;
                    mockData.category = "Deportes";
                    mockData.image = "/images/smart_ebike.jpg";
                    mockData.desc = "Bicicleta eléctrica inteligente. Motor de 250W, batería de litio removible, frenos de disco dobles y gran autonomía de 80km.";
                } else if (urlLower.includes("key") || urlLower.includes("teclado")) {
                    mockData.title = "Teclado Mecánico Retro Iluminado RGB - Keychron Q1 Brown Switches";
                    mockData.price = 2999;
                    mockData.oldPrice = 4299;
                    mockData.category = "Videojuegos";
                    mockData.image = "/images/keyboard.jpg";
                    mockData.desc = "Teclado mecánico premium layout 75% hot-swappable con switches mecánicos Gateron G Pro Brown lubricados de fábrica.";
                } else if (urlLower.includes("drone") || urlLower.includes("dron")) {
                    mockData.title = "Dron Profesional AeroNav 4K Pro con Estabilizador";
                    mockData.price = 6999;
                    mockData.oldPrice = 9999;
                    mockData.category = "Tecnología";
                    mockData.image = "/images/drone.jpg";
                    mockData.desc = "Dron profesional cuadricóptero con cámara 4K UHD, alcance de transmisión de 5km y GPS de retorno seguro.";
                }
            } else if (urlLower.includes("aliexpress") || urlLower.includes("aliex")) {
                mockData.store = "AliExpress";
                if (urlLower.includes("shoe") || urlLower.includes("tenis") || urlLower.includes("moda")) {
                    mockData.title = "Tenis Deportivos Running Aeon Flightforce";
                    mockData.price = 1599;
                    mockData.oldPrice = 2499;
                    mockData.category = "Moda";
                    mockData.image = "/images/sneakers.jpg";
                    mockData.desc = "Tenis de correr ultraligeros con retorno de energía y malla transpirable, perfectos para entrenamientos y maratones.";
                } else {
                    mockData.title = "Reloj Inteligente Smartwatch Deportivo TicWatch Pro 5";
                    mockData.price = 3699;
                    mockData.oldPrice = 5999;
                    mockData.category = "Tecnología";
                    mockData.image = "/images/smartwatch.jpg";
                    mockData.desc = "Smartwatch premium con WearOS, pantalla dual AMOLED y FSTN, barómetro, compás y gran resistencia.";
                }
            }

            // Fill Form states
            setFormTitle(mockData.title);
            setFormPrice(mockData.price);
            setFormOldPrice(mockData.oldPrice);
            setFormStore(mockData.store);
            setFormCategory(mockData.category);
            setFormImage(mockData.image);
            setFormDesc(mockData.desc);
            setFormLink(scrapeUrl + "?tag=chollohunter-20");

            setIsScraping(false);
            setScrapeSuccess(true);
            showToast("¡Datos extraídos con éxito!", "success");
        }, 1200);
    };

    // 6. Submit Manual / Scraped Offer Form
    const handleAddOfferSubmit = async (e) => {
        e.preventDefault();

        const priceNum = parseInt(formPrice);
        const oldPriceNum = parseInt(formOldPrice);

        if (priceNum >= oldPriceNum) {
            showToast("El precio de oferta debe ser menor al precio regular.", "info");
            return;
        }

        // Image fallback logic
        let finalImage = formImage.trim();
        if (!finalImage) {
            if (formCategory === "Tecnología") finalImage = "/images/gaming_laptop.jpg";
            else if (formCategory === "Deportes") finalImage = "/images/smart_ebike.jpg";
            else if (formCategory === "Videojuegos") finalImage = "/images/console.jpg";
            else if (formCategory === "Hogar") finalImage = "/images/air_fryer.jpg";
            else if (formCategory === "Moda") finalImage = "/images/sneakers.jpg";
            else finalImage = "/images/drone.jpg";
        }

        // Resolviendo y parseando enlace de afiliación en backend (Fase 3)
        let affiliateLink = formLink.trim();
        try {
            const res = await fetch(`/api/resolve-link?url=${encodeURIComponent(affiliateLink)}`);
            if (res.ok) {
                const data = await res.json();
                if (data.resolvedUrl) {
                    affiliateLink = data.resolvedUrl;
                }
            }
        } catch (err) {
            console.error("Error al procesar enlace de afiliación:", err);
        }

        const newOffer = {
            id: `offer-${Date.now()}`,
            title: formTitle.trim(),
            price: priceNum,
            oldPrice: oldPriceNum,
            store: formStore,
            category: formCategory,
            image: finalImage,
            link: affiliateLink,
            desc: formDesc.trim(),
            temp: 0,
            createdDate: new Date().toISOString(),
            voted: null
        };

        // Supabase Insert
        if (supabase) {
            try {
                const { error } = await supabase.from('offers').insert([{
                    id: newOffer.id,
                    title: newOffer.title,
                    desc: newOffer.desc,
                    price: newOffer.price,
                    old_price: newOffer.oldPrice,
                    store: newOffer.store,
                    category: newOffer.category,
                    image: newOffer.image,
                    link: newOffer.link,
                    temp: newOffer.temp,
                    created_date: newOffer.createdDate,
                    voted: newOffer.voted
                }]);
                if (error) throw error;
            } catch (err) {
                console.error("Fallo al registrar oferta en Supabase, guardando localmente:", err);
            }
        }

        // Local storage update
        const updatedOffers = [newOffer, ...offers];
        setOffers(updatedOffers);
        localStorage.setItem("chollohunter_offers", JSON.stringify(updatedOffers));

        // Reset fields
        setFormTitle('');
        setFormPrice('');
        setFormOldPrice('');
        setFormStore('Amazon');
        setFormCategory('Tecnología');
        setFormLink('');
        setFormImage('');
        setFormDesc('');
        setScrapeUrl('');
        setScrapeSuccess(false);
        setIsAddModalOpen(false);

        showToast("¡Oferta publicada exitosamente!", "success");
    };

    // --- Search & Filtering Calculation ---
    const filteredOffers = offers.filter(offer => {
        const titleStr = offer.title || '';
        const descStr = offer.desc || '';
        const storeStr = offer.store || '';
        
        const matchesQuery = 
            titleStr.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) || 
            descStr.toLowerCase().includes(debouncedSearchQuery.toLowerCase());
            
        const matchesCategory = activeCategory === 'all' || offer.category === activeCategory;
        
        // Búsqueda flexible de tienda
        const matchesStore = filterStore === 'all' || 
            storeStr.toLowerCase().includes(filterStore.toLowerCase());
            
        const matchesCountry = filterCountry === 'all' || getOfferCountry(offer) === filterCountry;
        
        return matchesQuery && matchesCategory && matchesStore && matchesCountry;
    });

    // Sort offers
    filteredOffers.sort((a, b) => {
        if (filterSort === 'hottest') return b.temp - a.temp;
        if (filterSort === 'newest') return new Date(b.createdDate) - new Date(a.createdDate);
        if (filterSort === 'discount') {
            const discA = (a.oldPrice - a.price) / a.oldPrice;
            const discB = (b.oldPrice - b.price) / b.oldPrice;
            return discB - discA;
        }
        if (filterSort === 'price-low') return a.price - b.price;
        return 0;
    });

    // Toggle navigation tab views
    const switchTab = (tab) => {
        setActiveTab(tab);
        setIsMobileDrawerOpen(false);
        if (tab === 'home') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    return (
        <>
            {/* Header (Glassmorphic) */}
            <header className="main-header">
                <div className="header-container">
                    <div className="logo">
                        <div className="logo-icon">
                            <i className="fa-solid fa-fire-flame-curved"></i>
                        </div>
                        <span>Chollo<span className="gradient-text">Hunter</span></span>
                    </div>
                    
                    <nav className="nav-links">
                        <a href="#" className={activeTab === 'home' ? 'active' : ''} onClick={() => switchTab('home')}>
                            <i className="fa-solid fa-house"></i> Inicio
                        </a>
                        <a href="#" onClick={() => { switchTab('home'); setTimeout(() => { document.querySelector('.categories-container')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 100); }}>
                            <i className="fa-solid fa-tags"></i> Categorías
                        </a>
                        <a href="#" className={activeTab === 'alerts' ? 'active' : ''} onClick={() => switchTab('alerts')}>
                            <i className="fa-solid fa-bell"></i> Mis Alertas
                        </a>
                        {user && (
                            <a href="#" className={activeTab === 'analytics' ? 'active' : ''} onClick={() => switchTab('analytics')}>
                                <i className="fa-solid fa-chart-simple"></i> Analíticas
                            </a>
                        )}
                        <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
                            <i className="fa-solid fa-plus"></i> Publicar Oferta
                        </button>
                        {user ? (
                            <div className="user-nav-profile" style={{ display: 'flex', alignItems: 'center', gap: '8px', borderLeft: '1px solid var(--border-color)', paddingLeft: '12px', marginLeft: '4px' }}>
                                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={user.email}>
                                    👤 {user.email}
                                </span>
                                <button className="btn btn-text" onClick={handleLogout} style={{ padding: '6px' }} aria-label="Cerrar Sesión">
                                    <i className="fa-solid fa-right-from-bracket" style={{ color: 'var(--text-dark)' }}></i>
                                </button>
                            </div>
                        ) : (
                            <button className="btn btn-secondary" onClick={() => { setAuthMode('login'); setIsAuthModalOpen(true); }} style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
                                <i className="fa-solid fa-right-to-bracket"></i> Ingresar
                            </button>
                        )}
                    </nav>

                    <button className="mobile-menu-toggle" onClick={() => setIsMobileDrawerOpen(true)}>
                        <i className="fa-solid fa-bars"></i>
                    </button>
                </div>
            </header>

            {/* Mobile Nav Drawer */}
            <div className={`mobile-drawer ${isMobileDrawerOpen ? 'open' : ''}`}>
                <div className="drawer-header">
                    <div className="logo">
                        <div className="logo-icon">
                            <i className="fa-solid fa-fire-flame-curved"></i>
                        </div>
                        <span>Chollo<span className="gradient-text">Hunter</span></span>
                    </div>
                    <button className="drawer-close" onClick={() => setIsMobileDrawerOpen(false)}>
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>
                <nav className="drawer-links">
                    <a href="#" className={activeTab === 'home' ? 'active' : ''} onClick={() => switchTab('home')}>
                        <i className="fa-solid fa-house"></i> Inicio
                    </a>
                    <a href="#" onClick={() => { switchTab('home'); setTimeout(() => { document.querySelector('.categories-container')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 300); }}>
                        <i className="fa-solid fa-tags"></i> Categorías
                    </a>
                    <a href="#" className={activeTab === 'alerts' ? 'active' : ''} onClick={() => switchTab('alerts')}>
                        <i className="fa-solid fa-bell"></i> Mis Alertas
                    </a>
                    {user && (
                        <a href="#" className={activeTab === 'analytics' ? 'active' : ''} onClick={() => switchTab('analytics')}>
                            <i className="fa-solid fa-chart-simple"></i> Analíticas
                        </a>
                    )}
                    <button className="btn btn-primary w-full" onClick={() => { setIsMobileDrawerOpen(false); setIsAddModalOpen(true); }}>
                        <i className="fa-solid fa-plus"></i> Publicar Oferta
                    </button>
                    <div style={{ margin: '15px 0', borderTop: '1px solid var(--border-color)', paddingTop: '15px' }}>
                        {user ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    👤 {user.email}
                                </span>
                                <button className="btn btn-secondary w-full" onClick={() => { setIsMobileDrawerOpen(false); handleLogout(); }}>
                                    <i className="fa-solid fa-right-from-bracket"></i> Cerrar Sesión
                                </button>
                            </div>
                        ) : (
                            <button className="btn btn-secondary w-full" onClick={() => { setIsMobileDrawerOpen(false); setAuthMode('login'); setIsAuthModalOpen(true); }}>
                                <i className="fa-solid fa-right-to-bracket"></i> Iniciar Sesión
                            </button>
                        )}
                    </div>
                </nav>
            </div>

            {/* Main App Layout */}
            {activeTab === 'home' && (
                <>
                    {/* Hero Section */}
                    <section className="hero-section">
                        <div className="hero-glow"></div>
                        <div className="hero-container">
                            <span className="badge"><i className="fa-solid fa-sparkles"></i> Potenciado con Supabase & IA</span>
                            <h1>Encuentra las mejores ofertas, <br/><span className="gradient-text">ahorra al instante</span></h1>
                            <p>Monitoreamos miles de productos en Amazon, AliExpress y más. Comparamos precios históricos para asegurarte chollos reales.</p>
                            
                            {/* Search & Filter Bar */}
                            <div className="search-container">
                                <div className="search-bar">
                                    <i className="fa-solid fa-magnifying-glass search-icon"></i>
                                    <input 
                                        type="text" 
                                        placeholder="Buscar tenis, laptops, bicis eléctricas..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                </div>
                                <div className="search-filters">
                                    <select value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)}>
                                        <option value="all">🌍 Todos los países</option>
                                        <option value="MX">🇲🇽 México</option>
                                        <option value="US">🇺🇸 Estados Unidos</option>
                                        <option value="ES">🇪🇸 España</option>
                                        <option value="UK">🇬🇧 Reino Unido</option>
                                        <option value="DE">🇩🇪 Alemania</option>
                                        <option value="FR">🇫🇷 Francia</option>
                                        <option value="CN">🇨🇳 China</option>
                                        <option value="JP">🇯🇵 Japón</option>
                                    </select>
                                    <select value={filterStore} onChange={(e) => setFilterStore(e.target.value)}>
                                        <option value="all">Todas las tiendas</option>
                                        <option value="Amazon">Amazon</option>
                                        <option value="AliExpress">AliExpress</option>
                                        <option value="eBay">eBay</option>
                                        <option value="MercadoLibre">Mercado Libre</option>
                                        <option value="Walmart">Walmart</option>
                                    </select>
                                    <select value={filterSort} onChange={(e) => setFilterSort(e.target.value)}>
                                        <option value="hottest">Más calientes (Temperatura)</option>
                                        <option value="newest">Más recientes</option>
                                        <option value="discount">Mayor descuento (%)</option>
                                        <option value="price-low">Precio: Bajo a Alto</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </section>

                    <main className="main-content">
                        {/* Categories Pill Filter */}
                        <div className="categories-container">
                            {['all', 'Tecnología', 'Moda', 'Hogar', 'Deportes', 'Videojuegos'].map((cat) => (
                                <button 
                                    key={cat}
                                    className={`category-pill ${activeCategory === cat ? 'active' : ''}`}
                                    onClick={() => setActiveCategory(cat)}
                                >
                                    {cat === 'all' ? 'Todos' : cat}
                                </button>
                            ))}
                        </div>

                        {/* Offers Grid */}
                        <div className="offers-grid-section">
                            <div className="section-title-bar">
                                <h2>Ofertas <span className="accent-text">Destacadas</span></h2>
                                <div className="grid-stats">
                                    Mostrando {filteredOffers.length} oferta{filteredOffers.length !== 1 ? 's' : ''}
                                </div>
                            </div>
                            
                            <div className="offers-grid">
                                {filteredOffers.length > 0 ? (
                                    filteredOffers.map((offer) => {
                                        const discountPct = Math.round(((offer.oldPrice - offer.price) / offer.oldPrice) * 100);
                                        const isHot = offer.temp >= 100;
                                        return (
                                            <article 
                                                className="offer-card" 
                                                key={offer.id}
                                                onClick={() => openOfferDetail(offer)}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <div className="card-img-container">
                                                    <img 
                                                        src={offer.image ? `${offer.image}?v=3` : ''} 
                                                        alt={offer.title} 
                                                        onError={(e) => { e.target.onerror = null; e.target.src = SVG_ASSETS.generic; }} 
                                                    />
                                                    <span className="card-badge-store">{getStoreIcon(offer.store)}</span>
                                                    <span className={`card-badge-temp ${isHot ? 'hot' : ''}`}>
                                                        <i className="fa-solid fa-fire"></i> {offer.temp}°
                                                    </span>
                                                </div>
                                                
                                                <div className="card-info">
                                                    <div className="card-header-row">
                                                        <span className="card-category">
                                                            {getCountryFlag(getOfferCountry(offer))} {offer.category}
                                                        </span>
                                                        <span className="card-time">{timeAgo(offer.createdDate)}</span>
                                                    </div>
                                                    
                                                    <h3 className="card-title" title={offer.title}>{offer.title}</h3>
                                                    
                                                    <div className="card-prices">
                                                        <span className="current">{formatPrice(offer.price)}</span>
                                                        <span className="old">{formatPrice(offer.oldPrice)}</span>
                                                        <span className="discount">-{discountPct}%</span>
                                                    </div>
                                                    
                                                    <div className="temp-voter">
                                                        <button 
                                                            className={`btn-vote vote-up ${myVotes[offer.id] === 'up' ? 'accent-text' : ''}`} 
                                                            onClick={(e) => handleVote(offer.id, 'up', e)}
                                                            aria-label="Calentar oferta"
                                                        >
                                                            <i className="fa-solid fa-plus-circle"></i>
                                                        </button>
                                                        <span className="vote-temp-value">{offer.temp}°C</span>
                                                        <button 
                                                            className="btn-vote vote-down" 
                                                            style={myVotes[offer.id] === 'down' ? { color: '#3b82f6' } : {}}
                                                            onClick={(e) => handleVote(offer.id, 'down', e)}
                                                            aria-label="Enfriar oferta"
                                                        >
                                                            <i className="fa-solid fa-minus-circle"></i>
                                                        </button>
                                                        
                                                        <button className="btn-card-action">
                                                            Ver Chollo
                                                        </button>
                                                    </div>
                                                </div>
                                            </article>
                                        );
                                    })
                                ) : (
                                    <div className="col-span-2 w-full text-center py-12" style={{ gridColumn: '1 / -1' }}>
                                        <i className="fa-solid fa-magnifying-glass-minus" style={{ fontSize: '3.5rem', color: 'var(--text-dark)', marginBottom: '16px', display: 'block' }}></i>
                                        <h4 style={{ fontSize: '1.25rem', marginBottom: '6px' }}>No se encontraron chollos</h4>
                                        <p style={{ color: 'var(--text-muted)' }}>Prueba ajustando los filtros o realizando otra búsqueda.</p>
                                    </div>
                                )}
                            </div>
                            
                            {hasMore && (
                                <div className="load-more-container" style={{ display: 'flex', justifyContent: 'center', marginTop: '40px', marginBottom: '20px' }}>
                                    <button 
                                        className="btn-load-more" 
                                        onClick={handleLoadMore}
                                        disabled={isLoadingMore}
                                        style={{ 
                                            padding: '12px 36px', 
                                            borderRadius: '50px', 
                                            fontWeight: '700', 
                                            background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                                            border: '1px solid #334155',
                                            color: '#e2e8f0',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s ease',
                                            boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
                                            fontSize: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px'
                                        }}
                                    >
                                        {isLoadingMore ? (
                                            <>
                                                <i className="fa-solid fa-spinner fa-spin"></i> Cargando...
                                            </>
                                        ) : (
                                            <>
                                                Cargar más chollos <i className="fa-solid fa-chevron-down"></i>
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>
                    </main>
                </>
            )}

            {activeTab === 'alerts' && (
                /* My Alerts Panel */
                <section className="alerts-section container">
                    <div className="alerts-header" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '20px', marginBottom: '30px' }}>
                        <div style={{ flex: '1 1 300px' }}>
                            <h2>Mis Alertas de <span className="accent-text">Precio</span></h2>
                            <p>Recibe notificaciones automáticas cuando tus ofertas favoritas bajen del precio objetivo.</p>
                        </div>
                        
                        {/* Botón de Notificaciones Web Push (Fase 5) */}
                        <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid #1e293b', borderRadius: '12px', padding: '16px', display: 'flex', alignItems: 'center', gap: '15px', backdropFilter: 'blur(10px)', flex: '0 1 auto' }}>
                            <div style={{ fontSize: '24px', color: '#f59e0b' }}>
                                <i className="fa-solid fa-bell"></i>
                            </div>
                            <div>
                                <h4 style={{ fontSize: '14px', margin: '0 0 4px 0', fontWeight: '700', color: '#f8fafc' }}>Notificaciones de Navegador</h4>
                                <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '0 0 8px 0' }}>Entérate al instante de bajadas de precio.</p>
                                <button 
                                    onClick={subscribeToNotifications}
                                    className="btn btn-secondary btn-small"
                                    style={{ 
                                        padding: '6px 16px', 
                                        fontSize: '11px', 
                                        borderRadius: '20px', 
                                        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                                        border: 'none',
                                        color: '#0f172a',
                                        fontWeight: '700',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Activar Notificaciones Push 🔔
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    {!user && (
                        <div style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRadius: '8px', padding: '12px 16px', marginBottom: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                            <span style={{ fontSize: '13px', color: '#93c5fd' }}>
                                <i className="fa-solid fa-circle-info" style={{ marginRight: '8px' }}></i> 
                                Inicia sesión para guardar tus alertas de forma segura en la nube y verlas en cualquier dispositivo.
                            </span>
                            <button 
                                className="btn btn-primary btn-small"
                                onClick={() => {
                                    setAuthMode('login');
                                    setIsAuthModalOpen(true);
                                }}
                                style={{ fontSize: '11px', padding: '6px 14px' }}
                            >
                                Iniciar Sesión
                            </button>
                        </div>
                    )}
                    
                    <div className="alerts-list">
                        {priceAlerts.length > 0 ? (
                            priceAlerts.map(alert => (
                                <div className="alert-item" key={alert.id}>
                                    <button 
                                        className="alert-item-delete" 
                                        onClick={() => handleDeleteAlert(alert.id)}
                                        aria-label="Eliminar alerta"
                                    >
                                        <i className="fa-solid fa-trash-can"></i>
                                    </button>
                                    <div className="alert-item-img">
                                        <img 
                                            src={alert.productImage} 
                                            alt={alert.productTitle}
                                            onError={(e) => { e.target.onerror = null; e.target.src = SVG_ASSETS.generic; }}
                                        />
                                    </div>
                                    <div className="alert-item-info">
                                        <h4 className="alert-item-title">{alert.productTitle}</h4>
                                        <div className="alert-item-price">
                                            Precio objetivo: <strong>{formatPrice(alert.targetPrice)}</strong><br/>
                                            <span style={{ fontSize: '0.8rem', color: 'var(--text-dark)' }}>Notificando a: {alert.userEmail}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="col-span-2 w-full text-center py-12" style={{ gridColumn: '1 / -1' }}>
                                <i className="fa-solid fa-bell-slash" style={{ fontSize: '3.5rem', color: 'var(--text-dark)', marginBottom: '16px', display: 'block' }}></i>
                                <h4 style={{ fontSize: '1.25rem', marginBottom: '6px' }}>No tienes alertas activas</h4>
                                <p style={{ color: 'var(--text-muted)' }}>Puedes configurar alertas de precio dentro del detalle de cualquier producto.</p>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {activeTab === 'analytics' && (
                /* Analytics Dashboard Panel (Fase 6) */
                <section className="alerts-section container" style={{ maxWidth: '900px' }}>
                    <div className="alerts-header" style={{ marginBottom: '30px' }}>
                        <h2>Dashboard de <span className="accent-text">Analíticas</span></h2>
                        <p>Monitorea el rendimiento de tus enlaces de afiliados, clics y conversiones globales.</p>
                    </div>

                    {analyticsData.isLoading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '300px', color: 'var(--text-muted)' }}>
                            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '2.5rem', marginBottom: '15px' }}></i>
                            <span>Cargando analíticas en vivo...</span>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                            {/* Tarjetas de Resumen */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                                <div style={{ background: 'var(--surface-dark-hover)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '20px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '2.5rem', color: '#ff4d24', marginBottom: '10px' }}>
                                        <i className="fa-solid fa-hand-pointer"></i>
                                    </div>
                                    <h4 style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '5px' }}>Total de Clics</h4>
                                    <span style={{ fontSize: '2rem', fontWeight: '800', color: '#fff' }}>{analyticsData.totalClicks}</span>
                                </div>

                                <div style={{ background: 'var(--surface-dark-hover)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '20px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '2.5rem', color: '#8b5cf6', marginBottom: '10px' }}>
                                        <i className="fa-solid fa-store"></i>
                                    </div>
                                    <h4 style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '5px' }}>Tienda Top</h4>
                                    <span style={{ fontSize: '1.25rem', fontWeight: '800', color: '#fff' }}>
                                        {Object.keys(analyticsData.clicksByStore).length > 0 
                                            ? Object.entries(analyticsData.clicksByStore).sort((a,b) => b[1]-a[1])[0][0]
                                            : 'Ninguna'}
                                    </span>
                                </div>

                                <div style={{ background: 'var(--surface-dark-hover)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '20px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '2.5rem', color: '#10b981', marginBottom: '10px' }}>
                                        <i className="fa-solid fa-earth-americas"></i>
                                    </div>
                                    <h4 style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '5px' }}>Región Top</h4>
                                    <span style={{ fontSize: '1.25rem', fontWeight: '800', color: '#fff' }}>
                                        {Object.keys(analyticsData.clicksByCountry).length > 0 
                                            ? getCountryFlag(Object.entries(analyticsData.clicksByCountry).sort((a,b) => b[1]-a[1])[0][0])
                                            : 'Ninguna'}
                                    </span>
                                </div>
                            </div>

                            {/* Columnas de Distribución */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '30px' }}>
                                {/* Clics por Tienda */}
                                <div style={{ background: 'var(--surface-dark)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '20px' }}>
                                    <h3 style={{ fontSize: '1.15rem', marginBottom: '20px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                                        <i className="fa-solid fa-chart-pie" style={{ color: '#ff4d24' }}></i> Clics por Tienda
                                    </h3>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                        {Object.keys(analyticsData.clicksByStore).length > 0 ? (
                                            Object.entries(analyticsData.clicksByStore).map(([store, count]) => {
                                                const pct = analyticsData.totalClicks > 0 ? Math.round((count / analyticsData.totalClicks) * 100) : 0;
                                                return (
                                                    <div key={store}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '5px' }}>
                                                            <span>{getStoreIcon(store)}</span>
                                                            <span style={{ fontWeight: '700' }}>{count} clics ({pct}%)</span>
                                                        </div>
                                                        <div style={{ background: 'var(--border-color)', height: '8px', borderRadius: '50px', overflow: 'hidden' }}>
                                                            <div style={{ background: 'linear-gradient(90deg, #ff4d24, #ff8c00)', height: '100%', width: `${pct}%` }}></div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '20px' }}>No hay registros de clics aún.</p>
                                        )}
                                    </div>
                                </div>

                                {/* Clics por País */}
                                <div style={{ background: 'var(--surface-dark)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '20px' }}>
                                    <h3 style={{ fontSize: '1.15rem', marginBottom: '20px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                                        <i className="fa-solid fa-globe" style={{ color: '#8b5cf6' }}></i> Clics por Región
                                    </h3>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                        {Object.keys(analyticsData.clicksByCountry).length > 0 ? (
                                            Object.entries(analyticsData.clicksByCountry).map(([country, count]) => {
                                                const pct = analyticsData.totalClicks > 0 ? Math.round((count / analyticsData.totalClicks) * 100) : 0;
                                                return (
                                                    <div key={country}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '5px' }}>
                                                            <span>{getCountryFlag(country)} {country === 'CN' ? 'China' : country === 'JP' ? 'Japón' : country === 'MX' ? 'México' : country === 'US' ? 'EUA' : country === 'ES' ? 'España' : country === 'UK' ? 'Reino Unido' : country === 'DE' ? 'Alemania' : 'Francia'}</span>
                                                            <span style={{ fontWeight: '700' }}>{count} clics ({pct}%)</span>
                                                        </div>
                                                        <div style={{ background: 'var(--border-color)', height: '8px', borderRadius: '50px', overflow: 'hidden' }}>
                                                            <div style={{ background: 'linear-gradient(90deg, #8b5cf6, #d946ef)', height: '100%', width: `${pct}%` }}></div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '20px' }}>No hay registros de clics aún.</p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Top Chollos más Populares */}
                            <div style={{ background: 'var(--surface-dark)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '25px', marginBottom: '20px' }}>
                                <h3 style={{ fontSize: '1.25rem', marginBottom: '20px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                                    <i className="fa-solid fa-fire-flame-curved" style={{ color: '#ff4d24' }}></i> Top 5 Chollos más Cliqueados
                                </h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                    {analyticsData.topProducts.length > 0 ? (
                                        analyticsData.topProducts.map((p, idx) => (
                                            <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '15px', paddingBottom: '15px', borderBottom: idx < analyticsData.topProducts.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                                                <div style={{ background: '#ff4d24', color: '#fff', width: '28px', height: '28px', borderRadius: '50px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: '800', fontSize: '0.9rem' }}>
                                                    {idx + 1}
                                                </div>
                                                <img 
                                                    src={p.image} 
                                                    alt={p.title} 
                                                    style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', background: '#090d16', border: '1px solid var(--border-color)' }}
                                                    onError={(e) => { e.target.onerror = null; e.target.src = SVG_ASSETS.generic; }}
                                                />
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <h4 style={{ fontSize: '0.95rem', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', margin: 0 }}>{p.title}</h4>
                                                    <span style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: '800' }}>{formatPrice(p.price)}</span>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <span style={{ display: 'block', fontSize: '1.15rem', fontWeight: '800', color: '#ff4d24' }}>{p.clickCount}</span>
                                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>clics</span>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '20px' }}>No hay suficientes datos de clics.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            )}

            {/* Modal: Price History & Details */}
            <div className={`modal ${isDetailModalOpen ? 'active' : ''}`}>
                <div className="modal-overlay" onClick={() => setIsDetailModalOpen(false)}></div>
                <div className="modal-content">
                    <button className="modal-close" onClick={() => setIsDetailModalOpen(false)}>
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                    {selectedOffer && (
                        <>
                            {/* Schema.org JSON-LD para SEO (Fase 6) */}
                            <script
                                type="application/ld+json"
                                dangerouslySetInnerHTML={{
                                    __html: JSON.stringify({
                                        "@context": "https://schema.org/",
                                        "@type": "Product",
                                        "name": selectedOffer.title,
                                        "image": [
                                            selectedOffer.image.startsWith('http') 
                                                ? selectedOffer.image 
                                                : typeof window !== 'undefined' 
                                                    ? `${window.location.origin}${selectedOffer.image}` 
                                                    : selectedOffer.image
                                        ],
                                        "description": selectedOffer.desc,
                                        "offers": {
                                            "@type": "Offer",
                                            "url": selectedOffer.link,
                                            "priceCurrency": "MXN",
                                            "price": selectedOffer.price,
                                            "itemCondition": "https://schema.org/NewCondition",
                                            "availability": "https://schema.org/InStock",
                                            "seller": {
                                                "@type": "Organization",
                                                "name": selectedOffer.store
                                            }
                                        }
                                    })
                                }}
                            />
                            <div className="modal-body-detail">
                            <div className="detail-product-info">
                                <div className="detail-img-container">
                                    <img 
                                        src={selectedOffer.image ? `${selectedOffer.image}?v=3` : ''} 
                                        alt={selectedOffer.title} 
                                        onError={(e) => { e.target.onerror = null; e.target.src = SVG_ASSETS.generic; }}
                                    />
                                    <span className="detail-badge-store">{getStoreIcon(selectedOffer.store)}</span>
                                </div>
                                <div className="detail-text">
                                    <div className="detail-header-row">
                                        <span className="detail-category">
                                            {getCountryFlag(getOfferCountry(selectedOffer))} {selectedOffer.category}
                                        </span>
                                        <div className={`temp-indicator ${selectedOffer.temp >= 100 ? 'accent-text' : ''}`}>
                                            <i className="fa-solid fa-fire"></i> <span>{selectedOffer.temp}°C</span>
                                        </div>
                                    </div>
                                    <h3>{selectedOffer.title}</h3>
                                    <p className="detail-description">{selectedOffer.desc || "Sin descripción adicional."}</p>
                                    
                                    <div className="detail-price-row">
                                        <div className="prices">
                                            <span className="current-price">{formatPrice(selectedOffer.price)}</span>
                                            <span className="old-price">{formatPrice(selectedOffer.oldPrice)}</span>
                                            <span className="discount-pill">
                                                -{Math.round(((selectedOffer.oldPrice - selectedOffer.price) / selectedOffer.oldPrice) * 100)}%
                                            </span>
                                        </div>
                                    </div>

                                    {/* User Alerts setup */}
                                    <div className="price-alert-setup">
                                        <h4><i className="fa-solid fa-bell"></i> Crear alerta para este producto</h4>
                                        <p>Te enviaremos un correo cuando baje del precio seleccionado.</p>
                                        <div className="alert-form-inline">
                                            <input 
                                                type="number" 
                                                placeholder="Precio objetivo (e.g. 1000)"
                                                value={alertTargetPrice}
                                                onChange={(e) => setAlertTargetPrice(e.target.value)}
                                            />
                                            <input 
                                                type="email" 
                                                placeholder="Tu correo electrónico"
                                                value={alertUserEmail}
                                                onChange={(e) => setAlertUserEmail(e.target.value)}
                                            />
                                            <button className="btn btn-secondary" onClick={handleSaveAlert}>
                                                Crear Alerta
                                            </button>
                                        </div>
                                    </div>

                                    <div className="detail-actions">
                                        <a 
                                            href={selectedOffer.link} 
                                            target="_blank" 
                                            rel="noopener noreferrer" 
                                            className="btn btn-primary btn-large btn-block"
                                            onClick={() => handleRecordClick(selectedOffer)}
                                        >
                                            Ir a la tienda <i className="fa-solid fa-arrow-up-right-from-square"></i>
                                        </a>
                                    </div>
                                </div>
                            </div>
                            
                            {/* Price Chart */}
                            <div className="detail-chart-section">
                                <h4><i className="fa-solid fa-chart-line"></i> Historial de Precios (Últimos 30 días)</h4>
                                <div className="chart-wrapper">
                                    <canvas ref={chartCanvasRef}></canvas>
                                </div>
                                <p className="chart-disclaimer">
                                    <i className="fa-solid fa-circle-info"></i> El precio mínimo registrado fue de <strong id="chart-min-price">MXN $0</strong> el día <span id="chart-min-date">-</span>.
                                </p>
                            </div>
                            
                            {/* Comments Section (Fase 3) */}
                            <div className="detail-comments-section" style={{ marginTop: '30px', borderTop: '1px solid #1f2937', paddingTop: '25px' }}>
                                <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '15px' }}>
                                    <i className="fa-solid fa-comments"></i> Discusión del Chollo ({comments.length})
                                </h4>
                                
                                {/* Lista de comentarios */}
                                <div className="comments-list" style={{ maxHeight: '250px', overflowY: 'auto', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '12px', paddingRight: '8px' }}>
                                    {isLoadingComments ? (
                                        <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                                            <i className="fa-solid fa-spinner fa-spin"></i> Cargando comentarios...
                                        </div>
                                    ) : comments.length > 0 ? (
                                        comments.map((comment) => (
                                            <div 
                                                key={comment.id} 
                                                className="comment-item"
                                                style={{ 
                                                    background: '#131b2e', 
                                                    border: '1px solid #1f2937', 
                                                    borderRadius: '8px', 
                                                    padding: '12px 16px',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: '6px',
                                                    position: 'relative'
                                                }}
                                            >
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#8b5cf6' }}>
                                                        {comment.user_email}
                                                    </span>
                                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                                        {new Date(comment.created_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                                <p style={{ margin: 0, fontSize: '13px', lineHeight: '1.5', color: '#e2e8f0', paddingRight: '20px' }}>{comment.content}</p>
                                                
                                                {user && user.id === comment.user_id && (
                                                    <button 
                                                        onClick={() => handleDeleteComment(comment.id)}
                                                        style={{ 
                                                            position: 'absolute', 
                                                            right: '12px', 
                                                            bottom: '12px', 
                                                            background: 'none', 
                                                            border: 'none', 
                                                            color: '#ef4444', 
                                                            cursor: 'pointer',
                                                            fontSize: '11px',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '4px',
                                                            padding: '4px'
                                                        }}
                                                        title="Eliminar comentario"
                                                    >
                                                        <i className="fa-solid fa-trash"></i>
                                                    </button>
                                                )}
                                            </div>
                                        ))
                                    ) : (
                                        <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '13px' }}>
                                            No hay comentarios todavía. ¡Sé el primero en opinar!
                                        </div>
                                    )}
                                </div>
                                
                                {/* Formulario para comentar */}
                                <form onSubmit={handleAddComment} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <textarea
                                        placeholder={user ? "Escribe lo que opinas de esta oferta..." : "Inicia sesión para poder escribir comentarios..."}
                                        value={newCommentContent}
                                        onChange={(e) => setNewCommentContent(e.target.value)}
                                        disabled={!user}
                                        rows={3}
                                        style={{
                                            width: '100%',
                                            padding: '12px',
                                            borderRadius: '8px',
                                            border: '1px solid #334155',
                                            background: '#090d16',
                                            color: '#e2e8f0',
                                            fontSize: '13px',
                                            resize: 'none',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                    {user ? (
                                        <button 
                                            type="submit" 
                                            className="btn btn-primary"
                                            style={{ alignSelf: 'flex-end', padding: '8px 24px', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}
                                        >
                                            Publicar Comentario
                                        </button>
                                    ) : (
                                        <button 
                                            type="button" 
                                            className="btn btn-secondary"
                                            onClick={() => {
                                                setAuthMode('login');
                                                setIsAuthModalOpen(true);
                                            }}
                                            style={{ alignSelf: 'flex-end', padding: '8px 24px', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}
                                        >
                                            Iniciar Sesión para Comentar
                                        </button>
                                    )}
                                </form>
                            </div>
                        </div>
                        </>
                    )}
                </div>
            </div>

            {/* Modal: Add / Scrape Offer */}
            <div className={`modal ${isAddModalOpen ? 'active' : ''}`}>
                <div className="modal-overlay" onClick={() => setIsAddModalOpen(false)}></div>
                <div className="modal-content modal-content-medium">
                    <button className="modal-close" onClick={() => setIsAddModalOpen(false)}>
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                    <div className="modal-header">
                        <h3><i className="fa-solid fa-plus-minus"></i> Publicar Nueva Oferta</h3>
                        <p>Publica manualmente o usa nuestro asistente de IA para extraer datos automáticamente.</p>
                    </div>
                    
                    <div className="scrape-tool-section">
                        <h4><i className="fa-solid fa-wand-magic-sparkles"></i> Auto-completar con IA (Simulado)</h4>
                        <p>Pega un enlace de Amazon o AliExpress y nuestro sistema extraerá la imagen, precio e info del producto.</p>
                        <div className="scrape-input-row">
                            <input 
                                type="url" 
                                placeholder="https://www.amazon.com.mx/dp/B0..." 
                                className="form-input"
                                value={scrapeUrl}
                                onChange={(e) => setScrapeUrl(e.target.value)}
                            />
                            <button className="btn btn-secondary" onClick={handleScrapeAI} disabled={isScraping}>
                                {!isScraping ? (
                                    <span id="scrape-btn-text">Analizar Enlace</span>
                                ) : (
                                    <span className="spinner"><i className="fa-solid fa-circle-notch fa-spin"></i></span>
                                )}
                            </button>
                        </div>
                        {scrapeSuccess && (
                            <div className="scrape-alert success">
                                <i className="fa-solid fa-circle-check"></i> ¡Enlace analizado con éxito por la IA! Formulario auto-completado.
                            </div>
                        )}
                    </div>

                    <hr className="modal-divider"/>

                    <form className="offer-form" onSubmit={handleAddOfferSubmit}>
                        <div className="form-grid">
                            <div className="form-group col-span-2">
                                <label>Título de la Oferta *</label>
                                <input 
                                    type="text" 
                                    required 
                                    placeholder="Ej: Audífonos Inalámbricos Sony WH-1000XM5 Cancelación de Ruido" 
                                    className="form-input"
                                    value={formTitle}
                                    onChange={(e) => setFormTitle(e.target.value)}
                                />
                            </div>
                            
                            <div className="form-group">
                                <label>Precio de Oferta ($ MXN) *</label>
                                <input 
                                    type="number" 
                                    required 
                                    min="0" 
                                    placeholder="Ej: 5499" 
                                    className="form-input"
                                    value={formPrice}
                                    onChange={(e) => setFormPrice(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label>Precio Regular ($ MXN) *</label>
                                <input 
                                    type="number" 
                                    required 
                                    min="0" 
                                    placeholder="Ej: 8499" 
                                    className="form-input"
                                    value={formOldPrice}
                                    onChange={(e) => setFormOldPrice(e.target.value)}
                                />
                            </div>

                            <div className="form-group">
                                <label>Tienda *</label>
                                <select className="form-input" value={formStore} onChange={(e) => setFormStore(e.target.value)}>
                                    <option value="Amazon">Amazon</option>
                                    <option value="AliExpress">AliExpress</option>
                                    <option value="eBay">eBay</option>
                                    <option value="MercadoLibre">Mercado Libre</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Categoría *</label>
                                <select className="form-input" value={formCategory} onChange={(e) => setFormCategory(e.target.value)}>
                                    <option value="Tecnología">Tecnología</option>
                                    <option value="Moda">Moda</option>
                                    <option value="Hogar">Hogar</option>
                                    <option value="Deportes">Deportes</option>
                                    <option value="Videojuegos">Videojuegos</option>
                                </select>
                            </div>

                            <div className="form-group col-span-2">
                                <label>Enlace de Afiliado *</label>
                                <input 
                                    type="url" 
                                    required 
                                    placeholder="https://www.amazon.com.mx/...&tag=tuid-20" 
                                    className="form-input"
                                    value={formLink}
                                    onChange={(e) => setFormLink(e.target.value)}
                                />
                                <span className="help-text">Agrega tu ID de afiliado al final del enlace para recibir comisiones.</span>
                            </div>

                            <div className="form-group col-span-2">
                                <label>URL de Imagen del Producto</label>
                                <input 
                                    type="text" 
                                    placeholder="Dejar vacío para usar la imagen predeterminada de la categoría" 
                                    className="form-input"
                                    value={formImage}
                                    onChange={(e) => setFormImage(e.target.value)}
                                />
                            </div>

                            <div className="form-group col-span-2">
                                <label>Descripción u Opinión del Chollo</label>
                                <textarea 
                                    rows="3" 
                                    placeholder="¿Por qué es un buen trato? Ej: Precio mínimo histórico, envío gratis..." 
                                    className="form-input"
                                    value={formDesc}
                                    onChange={(e) => setFormDesc(e.target.value)}
                                ></textarea>
                            </div>
                        </div>

                        <div className="form-actions">
                            <button type="button" className="btn btn-text" onClick={() => setIsAddModalOpen(false)}>
                                Cancelar
                            </button>
                            <button type="submit" className="btn btn-primary">
                                Publicar Oferta
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Modal: Autenticación (Fase 2) */}
            <div className={`modal ${isAuthModalOpen ? 'active' : ''}`}>
                <div className="modal-overlay" onClick={() => setIsAuthModalOpen(false)}></div>
                <div className="modal-content modal-content-small">
                    <button className="modal-close" onClick={() => setIsAuthModalOpen(false)}>
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                    
                    <div className="modal-header" style={{ marginBottom: '20px' }}>
                        <h3>
                            {authMode === 'login' && <><i className="fa-solid fa-right-to-bracket"></i> Iniciar Sesión</>}
                            {authMode === 'signup' && <><i className="fa-solid fa-user-plus"></i> Registrarse</>}
                            {authMode === 'magic' && <><i className="fa-solid fa-wand-magic-sparkles"></i> Acceso sin Contraseña</>}
                        </h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '6px' }}>
                            {authMode === 'login' && 'Ingresa a tu cuenta para calentar o enfriar ofertas.'}
                            {authMode === 'signup' && 'Regístrate para interactuar con la comunidad global.'}
                            {authMode === 'magic' && 'Te enviaremos un enlace mágico de acceso directo a tu correo.'}
                        </p>
                    </div>

                    {/* Selector de Pestañas de Autenticación */}
                    <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: 'var(--surface-dark-hover)', padding: '4px', borderRadius: 'var(--radius-sm)' }}>
                        <button 
                            type="button"
                            className={`btn ${authMode === 'login' ? 'btn-primary' : 'btn-text'}`} 
                            style={{ flex: 1, padding: '8px 4px', fontSize: '0.8rem', minWidth: 'auto' }}
                            onClick={() => setAuthMode('login')}
                        >
                            Ingresar
                        </button>
                        <button 
                            type="button"
                            className={`btn ${authMode === 'signup' ? 'btn-primary' : 'btn-text'}`} 
                            style={{ flex: 1, padding: '8px 4px', fontSize: '0.8rem', minWidth: 'auto' }}
                            onClick={() => setAuthMode('signup')}
                        >
                            Registrar
                        </button>
                        <button 
                            type="button"
                            className={`btn ${authMode === 'magic' ? 'btn-primary' : 'btn-text'}`} 
                            style={{ flex: 1, padding: '8px 4px', fontSize: '0.8rem', minWidth: 'auto' }}
                            onClick={() => setAuthMode('magic')}
                        >
                            Magic Link
                        </button>
                    </div>

                    <form onSubmit={handleAuthSubmit} className="offer-form" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        <div className="form-group">
                            <label>Correo Electrónico *</label>
                            <input 
                                type="email" 
                                required 
                                placeholder="ejemplo@correo.com" 
                                className="form-input"
                                value={authEmail}
                                onChange={(e) => setAuthEmail(e.target.value)}
                            />
                        </div>

                        {authMode !== 'magic' && (
                            <div className="form-group">
                                <label>Contraseña *</label>
                                <input 
                                    type="password" 
                                    required 
                                    minLength="6"
                                    placeholder="Mínimo 6 caracteres" 
                                    className="form-input"
                                    value={authPassword}
                                    onChange={(e) => setAuthPassword(e.target.value)}
                                />
                            </div>
                        )}

                        <button type="submit" className="btn btn-primary w-full btn-large" style={{ marginTop: '10px' }} disabled={isAuthLoading}>
                            {isAuthLoading ? (
                                <span className="spinner"><i className="fa-solid fa-circle-notch fa-spin"></i></span>
                            ) : (
                                authMode === 'login' ? 'Iniciar Sesión' : authMode === 'signup' ? 'Crear Cuenta' : 'Enviar Enlace Mágico'
                            )}
                        </button>
                    </form>

                    <div className="social-login-separator" style={{ display: 'flex', alignItems: 'center', margin: '20px 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        <div style={{ flex: 1, height: '1px', background: '#1f2937' }}></div>
                        <span style={{ padding: '0 10px' }}>O ingresa con</span>
                        <div style={{ flex: 1, height: '1px', background: '#1f2937' }}></div>
                    </div>
                    
                    <div className="social-login-buttons" style={{ display: 'flex', gap: '10px' }}>
                        <button 
                            type="button" 
                            className="btn btn-secondary w-full"
                            style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                justifyContent: 'center', 
                                gap: '8px', 
                                background: '#1e293b', 
                                border: '1px solid #334155',
                                cursor: 'pointer',
                                padding: '10px 12px',
                                fontSize: '0.85rem',
                                color: '#e2e8f0',
                                borderRadius: 'var(--radius-sm)'
                            }}
                            onClick={() => handleOAuthLogin('google')}
                        >
                            <i className="fa-brands fa-google" style={{ color: '#ea4335' }}></i> Google
                        </button>
                        <button 
                            type="button" 
                            className="btn btn-secondary w-full"
                            style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                justifyContent: 'center', 
                                gap: '8px', 
                                background: '#1e293b', 
                                border: '1px solid #334155',
                                cursor: 'pointer',
                                padding: '10px 12px',
                                fontSize: '0.85rem',
                                color: '#e2e8f0',
                                borderRadius: 'var(--radius-sm)'
                            }}
                            onClick={() => handleOAuthLogin('github')}
                        >
                            <i className="fa-brands fa-github" style={{ color: '#fff' }}></i> GitHub
                        </button>
                    </div>
                </div>
            </div>

            {/* Toast Notification System */}
            <div className="toast-container">
                {toasts.map(t => (
                    <div className={`toast ${t.type}`} key={t.id}>
                        <i className={`fa-solid ${t.type === 'success' ? 'fa-circle-check' : t.type === 'secondary' ? 'fa-bell' : 'fa-circle-info'}`}></i>
                        <span>{t.message}</span>
                    </div>
                ))}
            </div>

            {/* Premium Footer */}
            <footer className="main-footer">
                <div className="footer-container">
                    <div className="footer-brand">
                        <div className="logo">
                            <div className="logo-icon">
                                <i className="fa-solid fa-fire-flame-curved"></i>
                            </div>
                            <span>Chollo<span className="gradient-text">Hunter</span></span>
                        </div>
                        <p>Tu cazadora de ofertas inteligente. Ahorrar dinero nunca había sido tan fácil ni tan inteligente.</p>
                    </div>
                    <div className="footer-links">
                        <h5>Legales</h5>
                        <ul>
                            <li><a href="#">Divulgación de Afiliados</a></li>
                            <li><a href="#">Política de Privacidad</a></li>
                            <li><a href="#">Términos de Servicio</a></li>
                        </ul>
                    </div>
                    <div className="footer-copy">
                        <p>&copy; 2026 CholloHunter. Todos los derechos reservados. Participamos en programas de afiliados que nos permiten recibir pequeñas comisiones por compras recomendadas sin costo adicional para ti.</p>
                    </div>
                </div>
            </footer>
        </>
    );
}
