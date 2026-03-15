// 1. DÉCLARATION DES VARIABLES GLOBALES
let cart = JSON.parse(localStorage.getItem("cart")) || [];
let articlesAffiches = 6; // Nombre de produits à afficher au début
let categorieActuelle = 'tous'; // Pour garder le filtre actif
let searchQuery = "";//pour la recherche
const PROD_URL = " https://api.npoint.io/cf3d35db49c566bec370";

// 2. GESTION DU MENU BURGER & NAVBAR
const burger = document.getElementById('burger');
const navMenu = document.getElementById('nav-menu');

if (burger) {
    burger.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        burger.classList.toggle('active');
    });
}

// 3. CAROUSEL HERO (Images qui défilent)
function startHeroCarousel() {
    const items = document.querySelectorAll('.carousel-item');
    let currentIndex = 0;
    if (items.length === 0) return;

    setInterval(() => {
        items[currentIndex].classList.remove('active');
        currentIndex = (currentIndex + 1) % items.length;
        items[currentIndex].classList.add('active');
    }, 5000);
}


// 4. AFFICHAGE DU CATALOGUE (Avec Filtres, Recherche et "Voir Plus")

// TEST : 1 minute (60000ms). Remettre à 48 * 60 * 60 * 1000 après tes tests.
const QUARANTE_HUIT_HEURES = 48 * 60 * 60 * 1000;

function isProductNew(dateAdded) {
    if (!dateAdded) return false;
    return (Date.now() - dateAdded) < QUARANTE_HUIT_HEURES;
}

async function initCatalog(category = 'tous') {
    const catalog = document.getElementById('catalogue-items');
    if (!catalog) return;

    categorieActuelle = category; // On mémorise la catégorie

    try {
        const response = await fetch(`${PROD_URL}?t=${Date.now()}`);
        const products = await response.json();

        // 1. FILTRAGE PAR CATÉGORIE
        let filtered = category === 'tous'
            ? products
            : products.filter(p => p.category === category);

        // 2. FILTRAGE MULTI-CRITÈRES AVANCÉ (Nom, Catégorie, Prix)
        if (searchQuery) {
            // On sépare la recherche en plusieurs mots (ex: "montre 1500" devient ["montre", "1500"])
            const motsCles = searchQuery.toLowerCase().trim().split(/\s+/);

            filtered = filtered.filter(p => {
                // Pour chaque produit, on vérifie si TOUS les mots de la recherche sont présents
                return motsCles.every(mot => {
                    const nomMatch = p.name.toLowerCase().includes(mot);
                    const categorieMatch = p.category.toLowerCase().includes(mot);
                    const prixMatch = p.price.toString().includes(mot);

                    return nomMatch || categorieMatch || prixMatch;
                });
            });
        }

        // 3. TRI (Nouveautés en premier, puis par date)
        const maintenant = Date.now();
        const produitsTries = [...filtered].sort((a, b) => {
            const estNouveauA = (maintenant - (a.dateAdded || 0)) < QUARANTE_HUIT_HEURES;
            const estNouveauB = (maintenant - (b.dateAdded || 0)) < QUARANTE_HUIT_HEURES;
            if (estNouveauA && !estNouveauB) return -1;
            if (!estNouveauA && estNouveauB) return 1;
            return (b.dateAdded || 0) - (a.dateAdded || 0);
        });

        // 4. LIMITATION DU NOMBRE D'ARTICLES (Voir Plus)
        const aAfficher = produitsTries.slice(0, articlesAffiches);

        // 5. GÉNÉRATION DU HTML
        catalog.innerHTML = aAfficher.map(p => {
            const estNouveau = isProductNew(p.dateAdded);
            // Badge NEW positionné à droite
            const badgeNew = estNouveau ? `<span class="badge-new">NEW</span>` : '';

            return `
                <div class="card fade-in">
                    ${badgeNew}
                    <div class="category-badge">${p.category || 'Bijoux'}</div>
                    <img src="img/${p.image}" alt="${p.name}">
                    <h3>${p.name}</h3>
                    <p class="price">${p.price.toLocaleString()} FCFA</p>
                    <button class="btn-gold" onclick="addToCart(${p.id})">
                        <span class="icon">🛒</span> Ajouter au Panier
                    </button>
                </div>
            `;
        }).join('');

        // 6. GESTION DU BOUTON "VOIR PLUS"
        const btnContainer = document.getElementById('load-more-container');
        if (btnContainer) {
            // On cache le bouton s'il n'y a plus rien à afficher
            btnContainer.style.display = (articlesAffiches >= filtered.length) ? 'none' : 'block';
        }

    } catch (error) {
        console.error("Erreur lors du chargement des produits:", error);
    }
}

// --- ÉCOUTEURS D'ÉVÉNEMENTS ---

// 1. Bouton "Découvrir plus d'articles"
document.getElementById('btn-load-more')?.addEventListener('click', () => {
    articlesAffiches += 6;
    initCatalog(categorieActuelle);
});

// 2. Barre de recherche (Écoute la frappe au clavier)
document.getElementById('search-input')?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    articlesAffiches = 6; // On réinitialise le nombre d'articles au début
    initCatalog(categorieActuelle);
});


// 3. Filtres de catégories (Fonction appelée par tes boutons HTML)
window.filterCategory = function (cat) {
    // Gestion visuelle des boutons (classe active)
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.innerText.toLowerCase() === cat.toLowerCase() || (cat === 'tous' && btn.innerText === 'Tous')) {
            btn.classList.add('active');
        }
    });

    articlesAffiches = 6; // Reset
    initCatalog(cat);
};


// 5. GESTION DU PANIER (Logique core)
async function addToCart(id) {
    const response = await fetch(`${PROD_URL}?t=${Date.now()}`);
    const products = await response.json();
    const product = products.find(p => p.id === id);

    if (product) {
        // Vérifier si le produit est déjà dans le panier
        const existingItem = cart.find(item => item.id === id);

        if (existingItem) {
            existingItem.qty += 1; // On augmente la quantité
        } else {
            // On ajoute le produit avec qty = 1
            cart.push({ ...product, qty: 1 });
        }

        saveCart();
        showToast(`${product.name} ajouté !`);
    }
}
// Pour le message de coleur gold qui apparait apres l'ajout au panier
function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.innerText = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2500);
}

function saveCart() {
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
    if (document.getElementById('cart-list')) renderCart();

}

function updateCartCount() {
    const countEl = document.getElementById('cart-count');
    if (countEl) {
        // On ajoute "|| 1" au cas où qty serait indéfini
        const totalQty = cart.reduce((acc, item) => acc + (item.qty || 1), 0);
        countEl.innerText = totalQty;
    }
}

// 6. AFFICHAGE PAGE PANIER (panier.html)
async function renderCart() {
    const container = document.getElementById('cart-list');
    const totalEl = document.getElementById('cart-total');
    const formEl = document.getElementById('delivery-form');
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = `<p style="text-align:center; padding:50px; color:white;">Votre panier est vide.</p>`;
        if (totalEl) totalEl.innerText = "0 FCFA";
        if (formEl) formEl.style.display = "none";
        return;
    }

    if (formEl) formEl.style.display = "block";

    let total = 0;
    container.innerHTML = cart.map((item, index) => {
        // Sécurité : Si qty n'existe pas, on l'initialise à 1
        if (!item.qty) item.qty = 1;

        total += item.price * item.qty;

        return `
            <div class="cart-item">
                <img src="img/${item.image}" alt="${item.name}" class="img_panier">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <p>${item.price.toLocaleString()} FCFA</p>
                </div>
                <div class="qty-controls">
                    <button class="qty-btn" onclick="changeQty(${index}, -1)">-</button>
                    <span>${item.qty}</span>
                    <button class="qty-btn" onclick="changeQty(${index}, 1)">+</button>
                </div>
                <button class="remove-btn" onclick="removeItem(${index})">✕</button>
            </div>
        `;
    }).join('');

    if (totalEl) totalEl.innerText = total.toLocaleString() + " FCFA";
}

window.changeQty = function (index, delta) {
    cart[index].qty += delta;
    if (cart[index].qty < 1) cart.splice(index, 1);
    saveCart();
};

window.removeItem = function (index) {
    openConfirmModal(
        "Supprimer l’article",
        "Voulez-vous vraiment retirer cet article de votre panier ?",
        () => {
            cart.splice(index, 1);
            saveCart();
        }
    );
};

// Fonction pour sauvegarder la commande dans la base de données (JSON en ligne)
async function saveOrderToDB(orderData) {
    const ORDERS_PROD_URL = "https://api.npoint.io/1116d5b6accaee02a3cc"; // Utilise le même ID que dans admin.js

    try {
        // 1. Récupérer l'historique existant
        const response = await fetch(ORDERS_PROD_URL);
        let history = await response.json();

        // Si le JSON est vide (première commande), on initialise un tableau
        if (!Array.isArray(history)) history = [];

        // 2. Ajouter la nouvelle commande
        history.push(orderData);

        // 3. Renvoyer le tout (Méthode POST ou PUT selon npoint)
        await fetch(ORDERS_PROD_URL, {
            method: 'POST', // npoint accepte POST pour écraser/mettre à jour le JSON complet
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(history)
        });

        console.log("Commande enregistrée avec succès !");
    } catch (error) {
        console.error("Erreur lors de l'enregistrement de la commande:", error);
    }
}

// 7. COMMANDE WHATSAPP (CORRIGÉE)

window.checkout = async function () {
    const name = document.getElementById('name').value;
    const phone = document.getElementById('phone').value;
    const address = document.getElementById('address').value;
    const WHATSAPP_NUMBER = "237672081416";

    if (!name || !phone || !address) return alert("Veuillez remplir les informations de livraison.");
    if (cart.length === 0) return alert("Votre panier est vide !");

    // --- CRÉATION DE L'OBJET COMMANDE ---
    const newOrder = {
        id: Date.now(),
        date: new Date().toLocaleString('fr-FR'),
        read: false,
        client: { name, phone, address },
        items: cart.map(item => ({
            name: item.name,
            qty: item.qty,
            price: item.price,
            image: item.image // Indispensable pour l'affichage admin
        })),
        total: cart.reduce((acc, item) => acc + (item.price * (item.qty || 1)), 0)
    };

    // --- ENREGISTREMENT DANS LA DB ---
    await saveOrderToDB(newOrder);

    // --- PRÉPARATION DU MESSAGE WHATSAPP ---
    let message = `🏆 *COMMANDE LUXURY SHOP*\n\n`;
    message += `👤 *Client:* ${name}\n📱 *Tél:* ${phone}\n📍 *Adresse:* ${address}\n\n`;

    newOrder.items.forEach(item => {
        message += `- ${item.qty}x ${item.name} (${(item.price * item.qty).toLocaleString()} FCFA)\n`;
    });

    message += `\n💰 *TOTAL : ${newOrder.total.toLocaleString()} FCFA*`;
    message += `\n🕒 Livraison sous 24h à Douala`;

    // Ouvrir WhatsApp
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');

    // VIDER LE PANIER
    cart = [];
    saveCart();
    alert("Commande envoyée !");
};
// 8. LANCEMENT AU CHARGEMENT
document.addEventListener('DOMContentLoaded', () => {
    startHeroCarousel();
    initCatalog();
    updateCartCount();
    if (document.getElementById('cart-list')) renderCart();
});

window.addEventListener('scroll', () => {
    const reveals = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
    reveals.forEach(el => {
        let windowHeight = window.innerHeight;
        let revealTop = el.getBoundingClientRect().top;
        let revealPoint = 150;
        if (revealTop < windowHeight - revealPoint) {
            el.classList.add('active-reveal');
        }
    });
});
// Pour vider le panier
// window.clearCart = function (){
//     if(!confirm("Voulez-vous vraiment vider le panier ?"))
//         return;
//     cart = [];
//     saveCart();
// };

window.clearCart = function () {
    openConfirmModal(
        "Vider le panier",
        "Tous les articles seront supprimés du panier. Cette action est irréversible.",
        () => {
            cart = [];
            saveCart();
        }
    );
};

// Pour les animation du scolle
function revealOnScroll() {
    const elements = document.querySelectorAll(".reveal");
    elements.forEach(el => {
        const top = el.getBoundingClientRect().top;
        if (top < window.innerHeight - 100) {
            el.classList.add("active");
        }
    });
}

window.addEventListener("scroll", revealOnScroll);
document.addEventListener("DOMContentLoaded",
    revealOnScroll
);

// =======================
// MODALE CONFIRMATION
// =======================
let confirmCallback = null;

function openConfirmModal(title, message, callback) {
    const modal = document.getElementById("confirm-modal");
    if (!modal) return; // sécurité

    document.getElementById("modal-title").innerText = title;
    document.getElementById("modal-message").innerText = message;

    confirmCallback = callback;
    modal.classList.add("active");
}

function closeConfirmModal() {
    const modal = document.getElementById("confirm-modal");
    if (!modal) return;

    modal.classList.remove("active");
    confirmCallback = null;
}

// On attend que le DOM soit chargé
document.addEventListener("DOMContentLoaded", () => {
    const btnCancel = document.getElementById("modal-cancel");
    const btnConfirm = document.getElementById("modal-confirm");

    if (!btnCancel || !btnConfirm) return;

    btnCancel.addEventListener("click", closeConfirmModal);

    btnConfirm.addEventListener("click", () => {
        if (typeof confirmCallback === "function") {
            confirmCallback();
        }
        closeConfirmModal();
    });
});

document.addEventListener("keydown", e => {
    if (e.ctrlKey && e.shiftKey && e.key === 'A') {
        document.getElementById("admin-link").click();
    }
});

/* ==========================
   MODALE INFO (FORMULAIRE)
========================== */

function openInfoModal(title, message) {
    const modal = document.getElementById("confirm");
    if (!modal) return;

    document.getElementById("modal-title").innerText = title;
    document.getElementById("modal-message").innerText = message;

    modal.classList.add("active");
}

function closeInfoModal() {
    const modal = document.getElementById("confirm");
    if (!modal) return;

    modal.classList.remove("active");
}

document.addEventListener("DOMContentLoaded", () => {
    const btnClose = document.getElementById("modal-close");
    if (!btnClose) return;

    btnClose.addEventListener("click", closeInfoModal);
});


// Le code JavaScript (Option 1 - 5 secondes)

// --- ACCÈS ADMIN SECRET (5 SECONDES) ---

const logo = document.querySelector('.logo-circle'); // Assure-toi que c'est la bonne classe
let adminTimer;

if (logo) {
    // Événements pour PC
    logo.addEventListener('mousedown', startAdminTimer);
    logo.addEventListener('mouseup', cancelAdminTimer);
    logo.addEventListener('mouseleave', cancelAdminTimer);

    // Événements pour Mobile
    logo.addEventListener('touchstart', (e) => {
        // Empêche le menu contextuel "enregistrer l'image" de s'ouvrir sur mobile
        startAdminTimer();
    }, { passive: true });

    logo.addEventListener('touchend', cancelAdminTimer);
}

function startAdminTimer() {
    // On ajoute l'animation de pulsation visuelle
    logo.classList.add('logo-pressing');

    adminTimer = setTimeout(() => {
        // Petite vibration de succès (Mobile)
        if ("vibrate" in navigator) {
            navigator.vibrate([100, 50, 100]);
        }

        // Redirection vers la page de login
        window.location.href = 'admin-login.html';
    }, 5000); // 5000ms = 5 secondes
}

function cancelAdminTimer() {
    clearTimeout(adminTimer);
    logo.classList.remove('logo-pressing');
}

// avis 
const REVIEWS_URL = "https://api.npoint.io/c03f63a13c7b9fb0b7b3";

async function loadReviews() {
    const container = document.getElementById('testimonials-container');
    if(!container) return;

    try {
        const response = await fetch(REVIEWS_URL);
        const reviews = await response.json();

        // On affiche les avis du plus récent au plus ancien
        container.innerHTML = reviews.reverse().map(r => `
            <div class="testi-card">
                <p>"${r.comment}"</p>
                <span>- ${r.name}</span>
                <div class="stars">${"⭐".repeat(r.stars)}</div>
            </div>
        `).join('');
    } catch (e) {
        console.error("Erreur de chargement des avis");
    }
}

async function submitReview() {
    const name = document.getElementById('rev-name').value;
    const comment = document.getElementById('rev-comment').value;
    const stars = document.getElementById('rev-stars').value;

    if(!name || !comment) return alert("Veuillez remplir tous les champs !");

    const response = await fetch(REVIEWS_URL);
    let reviews = await response.json();

    const newReview = { id: Date.now(), name, comment, stars: parseInt(stars) };
    reviews.push(newReview);

    await fetch(REVIEWS_URL, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(reviews)
    });

    alert("Merci ! Votre avis a été enregistré.");
    location.reload(); // Rafraîchit pour voir l'avis
}

// Lancer le chargement au démarrage
document.addEventListener("DOMContentLoaded", loadReviews);